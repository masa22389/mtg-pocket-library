import test from 'node:test';import assert from 'node:assert/strict';
import {loadPrinting} from '../integrated-store.mjs';
const row={oracleId:'o'},printing={set:'tdm',number:'51'},english={id:'en-id',oracle_id:'o',lang:'en',set:'tdm',collector_number:'51',name:'A // B'};
const server=answers=>{const asked=[];return {asked,fetcher:async url=>{const code=url.split('/').pop();asked.push(code);const a=answers[code];return typeof a==='number'?{ok:false,status:a}:{ok:true,status:200,json:async()=>a};}};};
const pictures={resolve:async()=>({url:'https://files.hareruyamtg.com/jp.jpg',fallback:false})},none={resolve:async()=>({url:'',fallback:true})};
test('a Japanese printing Scryfall lacks takes the English data with the Japanese name and picture',async()=>{
 const s=server({ja:404,en:english}),r=await loadPrinting(row,printing,'ja',{fetcher:s.fetcher,images:pictures,japaneseName:'前 // 後'});
 assert.deepEqual(s.asked,['ja','en']);assert.equal(r.card.id,'en-id');assert.equal(r.card.lang,'ja');assert.equal(r.card.printed_name,'前 // 後');assert.equal(r.image,'https://files.hareruyamtg.com/jp.jpg');
});
test('without a known Japanese picture the chosen language is still kept',async()=>{
 const r=await loadPrinting(row,printing,'ja',{fetcher:server({ja:404,en:english}).fetcher,images:none});assert.equal(r.card.lang,'ja');assert.equal(r.image,'');assert.equal(r.card.printed_name,undefined);
});
test('a printing Scryfall has in the language is used as it is',async()=>{
 const s=server({ja:{...english,lang:'ja',id:'ja-id'}}),r=await loadPrinting(row,printing,'ja',{fetcher:s.fetcher,images:pictures});assert.deepEqual(s.asked,['ja']);assert.equal(r.card.id,'ja-id');assert.equal(r.image,'');
});
test('a busy server is an error, never the English print',async()=>{
 const s=server({ja:429,en:english});await assert.rejects(loadPrinting(row,printing,'ja',{fetcher:s.fetcher,images:pictures}),/少し待って/);assert.deepEqual(s.asked,['ja']);
 await assert.rejects(loadPrinting(row,printing,'en',{fetcher:server({en:404}).fetcher}),/見つかりません/);
});
