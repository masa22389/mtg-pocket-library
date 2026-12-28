import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';
const code=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8'),base='https://app.test/scanner/';
const sha=t=>createHash('sha256').update(t).digest('hex'),pack=(buildId,files)=>({buildId,assets:Object.entries(files).map(([path,t])=>({path,bytes:Buffer.byteLength(t),sha256:sha(t)}))});
function world(){
 const stores=new Map(),puts=[],server={files:{},asked:[]};let failPut=null;const key=k=>new URL(typeof k==='string'?k:k.url||k.href,base).href;
 const caches={keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),open:async n=>{if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);return {match:async k=>m.get(key(k))?.clone(),keys:async()=>[...m.keys()].map(url=>({url})),delete:async k=>m.delete(key(k)),put:async(k,r)=>{if(failPut?.(n,key(k)))throw Error('quota');puts.push([n,key(k)]);m.set(key(k),r.clone());}};}};
 const start=()=>{const on={},self={location:new URL(base+'sw.js'),addEventListener:(t,f)=>on[t]=f};vm.runInNewContext(code,{self,caches,crypto,URL,Response,Request,Uint8Array,Date,JSON,Set,Map,Error,importScripts(){},handleCardImageRequest:()=>false,fetch:async u=>{const p=String(u.href||u).slice(base.length);server.asked.push(p);return p in server.files?new Response(server.files[p]):new Response('',{status:404});}});
  return p=>new Promise(res=>on.message({data:{type:'PREPARE',pack:p},ports:[{postMessage:d=>{if(d.done||d.error)res(d);}}],waitUntil(){}}));};
 return {stores,puts,server,start,fail:f=>failPut=f,active:async()=>stores.get(await stores.get('mtg-pocket-hybrid-scanner-meta-v1').get(base+'active').clone().text())};
}
const v1={'a.bin':'big','b.js':'one','old.js':'gone'},v2={'a.bin':'big','b.js':'two!','new.js':'n'};
test('an update stores only changed files, drops removed ones and leaves one cache',async()=>{
 const w=world();w.server.files=v1;let send=w.start();assert.equal((await send(pack('1',v1))).done,true);
 w.server.files=v2;w.server.asked.length=w.puts.length=0;const d=await w.start()(pack('2',v2));assert.equal(d.done,true);assert.equal(d.reusedBytes,3);assert.deepEqual(w.server.asked,['b.js','new.js']);
 assert.ok(!w.puts.some(([,u])=>u.endsWith('a.bin')),'the unchanged file is not copied');const c=await w.active();
 assert.equal(await c.get(base+'b.js').clone().text(),'two!');assert.equal(await c.get(base+'a.bin').clone().text(),'big');assert.equal(c.has(base+'old.js'),false);assert.equal((await c.get(base+'pack.json').clone().json()).buildId,'2');assert.equal([...w.stores.keys()].filter(k=>k.includes('stage')).length,1);
});
test('a wrong download changes nothing',async()=>{
 const w=world();w.server.files=v1;await w.start()(pack('1',v1));w.server.files={...v2,'new.js':'tampered'};const d=await w.start()(pack('2',v2));assert.match(d.error,/Checksum/);
 const c=await w.active();assert.equal(await c.get(base+'b.js').clone().text(),'one');assert.equal((await c.get(base+'pack.json').clone().json()).buildId,'1');
});
test('an update cut short is not trusted and is finished next time',async()=>{
 const w=world();w.server.files=v1;await w.start()(pack('1',v1));w.server.files=v2;const name=[...w.stores.keys()].find(k=>k.includes('stage'));
 w.fail((n,u)=>n===name&&u.endsWith('new.js'));assert.ok((await w.start()(pack('2',v2))).error);assert.equal((await (await w.active()).get(base+'pack.json').clone().json()).buildId,'updating');
 w.fail(null);w.server.files=v1;assert.equal((await w.start()(pack('1',v1))).done,true,'also when going back to the earlier version');assert.equal(await (await w.active()).get(base+'b.js').clone().text(),'one');
});
test('a file the browser dropped is downloaded again',async()=>{
 const w=world();w.server.files=v1;await w.start()(pack('1',v1));(await w.active()).delete(base+'a.bin');w.server.files=v2;assert.equal((await w.start()(pack('2',v2))).done,true);assert.ok((await w.active()).has(base+'a.bin'));
});
