const $=selector=>document.querySelector(selector);
const dialog=$('#widget-dialog'),form=$('#settings'),username=$('#username'),theme=$('#theme');
const image=$('#widget-preview'),empty=$('#preview-empty'),error=$('#preview-error');
const snippet=$('#snippet'),copy=$('#copy'),state=$('#data-state'),note=$('#counter-note');
let generation=0,controller,timer,imageUrl;
const validUsername=()=>/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username.value)&&!username.value.includes('--');

function resetPreview(){
  generation++;controller?.abort();
  if(imageUrl){URL.revokeObjectURL(imageUrl);imageUrl=null;}
  image.hidden=true;image.removeAttribute('src');error.hidden=true;empty.hidden=false;
  empty.querySelector('h3').textContent='Your profile goes here.';
  empty.querySelector('p').textContent='Enter your username to load your recorded views.';
  snippet.value='';copy.disabled=true;state.textContent='WAITING FOR USERNAME';
  note.textContent='Transparent SVG · Last seven days · UTC';$('#copy-status').textContent='';
}

async function update(){
  clearTimeout(timer);resetPreview();
  const entered=username.value;
  const valid=validUsername();
  username.setAttribute('aria-invalid',String(Boolean(entered)&&!valid));
  $('#username-error').textContent=entered&&!valid?'Enter a valid GitHub username (letters, numbers and single hyphens).':'';
  if(!entered||!valid)return;
  const sequence=generation;
  controller=new AbortController();
  state.textContent='LOADING COUNTS';
  empty.querySelector('h3').textContent='Loading your views…';
  empty.querySelector('p').textContent='Reading the counts recorded for @'+entered+'.';
  try{
    const query=new URLSearchParams({username:entered,theme:theme.value});
    const [statsResponse,svgResponse]=await Promise.all([
      fetch('/api/counters/'+encodeURIComponent(entered),{signal:controller.signal}),
      fetch('/preview.svg?'+query,{signal:controller.signal}),
    ]);
    if(!statsResponse.ok||!svgResponse.ok)throw new Error('Counts unavailable');
    const [stats,svg]=await Promise.all([statsResponse.json(),svgResponse.blob()]);
    if(sequence!==generation)return;
    imageUrl=URL.createObjectURL(svg);
    image.src=imageUrl;image.alt='Profile views recorded for @'+entered;image.hidden=false;
    empty.hidden=true;state.textContent='RECORDED COUNTS';
    note.textContent=stats.total===0?'No views recorded yet. Counting starts when you embed it.':stats.total.toLocaleString()+' requests recorded · Last seven days · UTC';
    const embed=new URL('/stats/'+encodeURIComponent(entered),location.origin);
    embed.search=new URLSearchParams({theme:theme.value});
    snippet.value='![Profile views for @'+entered+']('+embed.href+')';
    copy.disabled=false;
  }catch(reason){
    if(reason.name==='AbortError'||sequence!==generation)return;
    empty.hidden=true;error.hidden=false;state.textContent='COUNTS UNAVAILABLE';
  }
}

$('#profile-tile').addEventListener('click',()=>{dialog.showModal();username.focus();});
$('#close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{clearTimeout(timer);resetPreview();form.reset();username.removeAttribute('aria-invalid');$('#username-error').textContent='';empty.querySelector('h3').textContent='Your profile goes here.';empty.querySelector('p').textContent='Enter your username to load your recorded views.';});
username.addEventListener('input',()=>{resetPreview();clearTimeout(timer);timer=setTimeout(update,300);});
theme.addEventListener('change',update);
form.addEventListener('submit',event=>{event.preventDefault();update();});
$('#retry-preview').addEventListener('click',update);
copy.addEventListener('click',async()=>{
  if(copy.disabled)return;
  try{await navigator.clipboard.writeText(snippet.value);$('#copy-status').textContent='Copied. Paste it into your profile README.';}
  catch{snippet.focus();snippet.select();$('#copy-status').textContent='Select and copy the code above.';}
});
$('#widget-search').addEventListener('input',event=>{const query=event.target.value.trim().toLowerCase();const match='profile views counter visits svg'.includes(query);$('#profile-tile').hidden=!match;$('#no-results').hidden=match;});

try{
  const response=await fetch('/api/themes');if(!response.ok)throw new Error('Themes unavailable');
  const palettes=await response.json();
  const seen=new Set();
  theme.replaceChildren(...Object.entries(palettes).filter(([,palette])=>{const name=palette.name.toLowerCase();if(seen.has(name))return false;seen.add(name);return true;}).map(([id,palette])=>{const option=document.createElement('option');option.value=id;option.textContent=palette.name;return option;}));
}catch{$('#themes-error').textContent='Theme catalog unavailable. Classic is still available.';}
