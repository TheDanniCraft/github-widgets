import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {createApp} from './server.mjs';
import {sqliteStore, redisStore} from './stores.mjs';

async function launch(path) {
  const app=createApp(sqliteStore(path)); app.listen(0,'127.0.0.1'); await once(app,'listening');
  return {app, url:`http://127.0.0.1:${app.address().port}`, close:()=>new Promise((resolve,reject)=>app.close(error=>error?reject(error):resolve()))};
}
test('persistent counts, concurrent requests, isolation and read-only previews',async()=>{
  const dir=mkdtempSync(join(dirname(fileURLToPath(import.meta.url)),'.test-data-'));
  let service;
  try {
    service=await launch(join(dir,'counts.sqlite'));
    const request=(path,init)=>fetch(service.url+path,init);
    assert.equal((await request('/')).status,200);
    assert.equal((await request('/preview.svg')).status,400);
    let preview=await request('/preview.svg?username=Alice');
    assert.match(await preview.text(),/Profile views: 0/);
    await request('/preview.svg?username=Alice');
    let response=await request('/stats/Alice');
    assert.match(await response.text(),/Profile views: 1 —/);
    assert.equal(response.headers.get('content-type'),'image/svg+xml');
    assert.match(response.headers.get('cache-control'),/no-store/);
    await request('/stats/alice',{method:'HEAD'});
    await Promise.all(Array.from({length:20},()=>request('/stats/ALICE')));
    response=await request('/stats/alice'); assert.match(await response.text(),/Profile views: 22 —/);
    response=await request('/stats/bob'); assert.match(await response.text(),/Profile views: 1 —/);
    assert.equal((await request('/stats/alice',{method:'POST'})).status,405);
    assert.equal((await request('/stats/%3Cscript%3E')).status,404);
    assert.equal((await request('/stats/'+ 'a'.repeat(65))).status,404);
    response=await request('/preview.svg?username=Alice&accent=%22%3E%3Cscript%3E&theme=light');
    const svg=await response.text(); assert.doesNotMatch(svg,/<script>/); assert.match(svg,/#808080/);
    assert.match(svg,/Profile views: 22/);
    const realStats=await (await request('/api/counters/Alice')).json();
    assert.equal(realStats.total,22);
    assert.ok(realStats.history.length>0);
    await service.close(); service=await launch(join(dir,'counts.sqlite'));
    response=await fetch(service.url+'/stats/alice'); assert.match(await response.text(),/Profile views: 23 —/);
  } finally {if(service?.app.listening) await service.close(); rmSync(dir,{recursive:true,force:true});}
});

test('Redis atomically counts concurrent hits and preserves read-only requests',{skip:!process.env.TEST_REDIS_URL},async()=>{
  const store=await redisStore(process.env.TEST_REDIS_URL);
  const summary=async(...args)=>{const {total,today}=await store.hit(...args);return {total,today};};
  const id='test-'+crypto.randomUUID();
  try {
    assert.deepEqual(await summary(id,'2026-11-03',false),{total:0,today:0});
    await Promise.all(Array.from({length:40},()=>store.hit(id,'2026-11-03',true)));
    assert.deepEqual(await summary(id,'2026-11-03',false),{total:40,today:40});
    assert.deepEqual(await summary(id,'2026-11-04',true),{total:41,today:1});
  } finally {await store.close();}
});

test('storage outages return unavailable instead of a misleading count',async()=>{
  const store={hit:async()=>{throw new Error('offline');},healthy:async()=>{throw new Error('offline');},close:async()=>{}};
  const app=createApp(store);app.listen(0,'127.0.0.1');await once(app,'listening');
  const base=`http://127.0.0.1:${app.address().port}`;
  try{
    assert.equal((await fetch(base+'/stats/alice')).status,503);
    assert.equal((await fetch(base+'/healthz')).status,503);
    assert.equal((await fetch(base+'/preview.svg?username=Alice')).status,503);
  }finally{await new Promise(resolve=>app.close(resolve));}
});

test('new counter limit leaves existing counters working and stores nothing over the limit',async()=>{
  const app=createApp(sqliteStore(':memory:'),{newCountersPerMinute:2});app.listen(0,'127.0.0.1');await once(app,'listening');
  const base=`http://127.0.0.1:${app.address().port}`;
  const total=async name=>(await (await fetch(`${base}/api/counters/${name}`)).json()).total;
  try{
    for(const name of ['one','two','three'])assert.equal((await fetch(`${base}/stats/${name}`)).status,200);
    await fetch(base+'/stats/one');
    assert.equal(await total('one'),2);
    assert.equal(await total('two'),1);
    assert.equal(await total('three'),0);
  }finally{await new Promise(resolve=>app.close(resolve));}
});

test('legal links appear only when configured with valid URLs',async()=>{
  for(const [legal,expected] of [[{},false],[{imprint:'javascript:alert(1)'},false],[{imprint:'https://example.com/imprint'},true]]){
    const app=createApp(sqliteStore(':memory:'),{legal});app.listen(0,'127.0.0.1');await once(app,'listening');
    try{
      const html=await (await fetch(`http://127.0.0.1:${app.address().port}/`)).text();
      assert.equal(html.includes('>Imprint</a>'),expected);
      assert.doesNotMatch(html,/legal-links -->|javascript:/);
    }finally{await new Promise(resolve=>app.close(resolve));}
  }
});
