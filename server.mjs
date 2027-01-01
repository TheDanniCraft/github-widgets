import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {options, renderWidget} from './widget.mjs';
import {sqliteStore, redisStore} from './stores.mjs';
import {themes} from './themes.mjs';

const root = dirname(fileURLToPath(import.meta.url));

// Global limit on new counters. Per-IP limits do not work here: GitHub loads every README image through its own proxy.
function perMinute(limit, now = Date.now) {
  let windowStart=0, used=0;
  return () => {
    if (now()-windowStart >= 60_000) {windowStart=now(); used=0;}
    return used < limit ? (used++, true) : false;
  };
}

// Optional footer links for public instances.
function legalLinks({imprint, privacy}) {
  const link=(url,label)=>/^https?:\/\/[^\s"<>]+$/.test(url||'')?`<a href="${url}">${label}</a>`:'';
  const links=[link(imprint,'Imprint'),link(privacy,'Privacy')].filter(Boolean);
  return links.length?`<span class="legal-links">${links.join(' ')}</span>`:'';
}

export function createApp(store = sqliteStore(resolve(root, 'data/counters.sqlite')), {newCountersPerMinute = 0, legal = {}} = {}) {
  const allowNewCounter = perMinute(newCountersPerMinute);
  // Existing counters always count. Over the limit, an unknown name still gets its widget, but nothing is stored.
  const mayCount = async (id,day) => !newCountersPerMinute || (await store.hit(id,day,false)).total > 0 || allowNewCounter();
  const page=readFileSync(resolve(root,'public/index.html'),'utf8').replace('<!-- legal-links -->',()=>legalLinks(legal));
  const assets=new Map([
    ['/app.css',['text/css; charset=utf-8',readFileSync(resolve(root,'public/app.css'))]],
    ['/app.js',['text/javascript; charset=utf-8',readFileSync(resolve(root,'public/app.js'))]],
  ]);
  const server = createServer(async (req,res) => {
    const send = (status, type, body) => {res.writeHead(status, {'Content-Type':type,'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'}); res.end(req.method === 'HEAD' ? undefined : body);};
    try {
      const url = new URL(req.url, 'http://localhost');
      if (!['GET','HEAD'].includes(req.method)) {res.setHeader('Allow','GET, HEAD'); return send(405,'text/plain','Method not allowed');}
      if (url.pathname === '/healthz') {await store.healthy();return send(200,'application/json','{"status":"ok"}');}
      if (url.pathname === '/api/themes') return send(200,'application/json',JSON.stringify(themes));
      if (assets.has(url.pathname)) {const [type,body]=assets.get(url.pathname);return send(200,type,body);}
      if (url.pathname === '/') return send(200,'text/html; charset=utf-8',page);
      if (url.pathname === '/preview.svg') {
        const config=options(url.searchParams);
        if(!config.username)return send(400,'text/plain','A valid username is required');
        const day=new Date().toISOString().slice(0,10);
        const {total,today,history}=await store.hit(config.username.toLowerCase(),day,false);
        return send(200,'image/svg+xml',renderWidget(total,today,config,history,day));
      }
      const match = /^\/(stats|api\/counters)\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,63})$/.exec(url.pathname);
      if (!match) return send(404,'text/plain','Not found');
      const id = match[2].toLowerCase();
      const day = new Date().toISOString().slice(0,10);
      const increment = req.method === 'GET' && match[1]==='stats' && await mayCount(id,day);
      const {total,today,history} = await store.hit(id,day,increment);
      if(match[1]==='api/counters')return send(200,'application/json',JSON.stringify({username:match[2],total,today,history,asOf:day}));
      return send(200,'image/svg+xml',renderWidget(total,today,{...options(url.searchParams),username:match[2]},history,day));
    } catch {console.error('Widget request failed'); send(503,'text/plain','Widget service temporarily unavailable');}
  });
  server.on('close',()=>store.close());
  return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const store=process.env.REDIS_URL ? await redisStore(process.env.REDIS_URL) : sqliteStore(process.env.DB_PATH || resolve(root,'data/counters.sqlite'));
  const server=createApp(store,{newCountersPerMinute:Number(process.env.NEW_COUNTERS_PER_MINUTE)||0,legal:{imprint:process.env.IMPRINT_URL,privacy:process.env.PRIVACY_URL}});
  server.listen(port, process.env.HOST || '127.0.0.1',()=>console.log(`GitHub Widgets: http://localhost:${port}`));
  for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>{
    server.close(()=>process.exit(0));
    setTimeout(()=>process.exit(1),10000).unref();
  });
}
