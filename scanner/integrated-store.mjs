// Scanner drafts and collection consumption use the main application's IndexedDB.
const draftKey='mtg-pocket.scannerHybrid.v1',ownedKey='mtg-pocket.collection.v1';
let queue=Promise.resolve(),failure=null,revision=null;
export function withOwnedOptions(card,{quantity=1,condition='NM',location=''}={}){
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>9999)throw Error('追加枚数は1〜9999の整数で指定してください');
 if(!['NM','SP','MP','HP','Poor'].includes(condition))throw Error('カードの状態を確認してください');
 return {...card,quantity,condition,location:String(location).trim()};
}
function mergeOwned(collection,incoming){const match=collection.find(c=>c.scryfallId===incoming.scryfallId&&c.language===incoming.language&&c.finish===incoming.finish&&(c.condition||'NM')===(incoming.condition||'NM')&&(c.location||'')===(incoming.location||''));if(match){const total=Number(match.quantity||0)+incoming.quantity;if(!Number.isSafeInteger(total))throw Error('所持枚数が大きすぎます');match.quantity=total;}else collection.unshift(incoming);}
async function transact(action,snapshot){
 const db=await window.scannerCollection.database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('values',action==='read'?'readonly':'readwrite'),store=tx.objectStore('values');let result,error;
  tx.oncomplete=()=>{revision=result?.revision||0;resolve(result);};tx.onabort=()=>reject(error||tx.error||Error('保存が中断されました'));tx.onerror=()=>{};
  const req=store.get(draftKey);req.onsuccess=()=>{try{
   const saved=JSON.parse(req.result||'{"events":[],"logs":[]}');if(!Array.isArray(saved.events)||!Array.isArray(saved.logs))throw Error('スキャンリストを読み込めません');
   if(action!=='read'&&revision!==null&&(saved.revision||0)!==revision)throw Error('別のスキャン画面でリストが変更されました。再読み込みしてください');result=saved;if(action==='save'){result={...snapshot,revision:(saved.revision||0)+1};store.put(JSON.stringify(result),draftKey);}
   if(action==='removeSelected'){const ids=new Set(snapshot.ids);if(!ids.size)throw Error('カードを選択してください');result={...saved,revision:(saved.revision||0)+1,events:saved.events.filter(row=>!ids.has(row.id))};store.put(JSON.stringify(result),draftKey);}
   if(action==='remove'){result={...saved,revision:(saved.revision||0)+1,events:saved.events.filter(row=>row.id!==snapshot.id)};store.put(JSON.stringify(result),draftKey);}
   if(action==='commit'||action==='commitOne'||action==='commitSelected'){
    const selected=action==='commitSelected'?new Set(snapshot.ids):null;if(selected&&(!selected.size||saved.events.filter(r=>selected.has(r.id)&&r.confirmed).length!==selected.size))throw Error('選択したカードの収録版情報を確認できません。再読み込みしてください');const confirmed=saved.events.filter(r=>r.confirmed&&(action==='commit'||(selected?selected.has(r.id):r.id===snapshot.id)));if(!confirmed.length)throw Error('版・言語・仕様を確認したカードがありません');
    const request=store.get(ownedKey);request.onsuccess=()=>{try{
     const collection=JSON.parse(request.result||'[]');if(!Array.isArray(collection))throw Error('所持データを読み込めません');
     for(const row of confirmed){const card=action==='commitOne'?withOwnedOptions(row.confirmed,snapshot.options):{...row.confirmed};if(!card.scryfallId||!Number.isSafeInteger(card.quantity)||card.quantity<1)throw Error('保存するカード情報が不正です');mergeOwned(collection,card);}
     result={...saved,revision:(saved.revision||0)+1,events:saved.events.filter(r=>!confirmed.some(c=>c.id===r.id))};
     store.put(JSON.stringify(collection),ownedKey);store.put(JSON.stringify(result),draftKey);
    }catch(e){error=e;tx.abort();}};
   }
  }catch(e){error=e;tx.abort();}};
 });
}
export const integratedStore={
 async ownedTotal(oracleId){const db=await window.scannerCollection.database();return new Promise((resolve,reject)=>{const r=db.transaction('values').objectStore('values').get(ownedKey);r.onsuccess=()=>{try{resolve(JSON.parse(r.result||'[]').filter(c=>c.oracleId===oracleId).reduce((n,c)=>n+Number(c.quantity||0),0))}catch(e){reject(e)}};r.onerror=()=>reject(r.error);});},
 async read(){await queue;if(failure)throw failure;return transact('read');},
 save(snapshot){const copy=structuredClone(snapshot);const operation=queue.then(()=>{if(failure)throw failure;return transact('save',copy)});queue=operation.catch(e=>{failure=e});return operation;},
 async remove(id){await queue;if(failure)throw failure;return transact('remove',{id});},
 async removeSelected(ids){await queue;if(failure)throw failure;return transact('removeSelected',{ids:[...ids]});},
 async commitSelected(ids){await queue;if(failure)throw failure;const result=await transact('commitSelected',{ids:[...ids]});try{sessionStorage.setItem('mtg-pocket.scannerCollectionChanged','1')}catch{}return result;},
 async commit(){await queue;if(failure)throw failure;const result=await transact('commit');try{sessionStorage.setItem('mtg-pocket.scannerCollectionChanged','1')}catch{}return result;},
 async commitOne(id,options){await queue;if(failure)throw failure;const result=await transact('commitOne',{id,options});try{sessionStorage.setItem('mtg-pocket.scannerCollectionChanged','1')}catch{}return result;},
 async flush(){await queue;if(failure)throw failure;}
};
// Scryfall lists many Japanese (and other language) printings in English only. Those take the English print's data and ID,
// as the main app does, with the chosen language and, when known, the Japanese name and picture of that exact printing.
export async function loadPrinting(row,printing,language,{fetcher=(...a)=>fetch(...a),images=globalThis.MtgCardImages,japaneseName=''}={}){
 const get=code=>fetcher(`https://api.scryfall.com/cards/${encodeURIComponent(printing.set)}/${encodeURIComponent(printing.number)}/${code}`,{signal:AbortSignal.timeout(15000)});
 let response=await get(language),english=false;
 if(response.status===404&&language!=='en'){response=await get('en');english=true;}
 if(!response.ok)throw Error(response.status===404?'この収録版のカード情報が見つかりません。別の収録版を選んでください。':'カード情報を取得できません。少し待ってからもう一度お試しください。');
 const card=await response.json();if(!english)return {card,image:''};
 if(card.lang!=='en')throw Error('選択したカード・収録版・言語と取得情報が一致しません');
 const found=language==='ja'&&images?await images.resolve({set:printing.set,number:printing.number,oracleId:row.oracleId,language}):null,image=found&&!found.fallback?found.url:'';
 return {card:{...card,lang:language,oracle_id:card.oracle_id||row.oracleId,...(language==='ja'&&/[ぁ-んァ-ン一-龯]/u.test(japaneseName)?{printed_name:japaneseName}:{})},image};
}
export function verifyPrinting(row,printing,card,language,finish){
 const ids=[card.oracle_id,...(card.card_faces||[]).map(f=>f.oracle_id)];
 if(!ids.includes(row.oracleId)||card.set!==printing.set||String(card.collector_number)!==String(printing.number)||card.lang!==language)throw Error('選択したカード・収録版・言語と取得情報が一致しません');
 return window.scannerCollection.compact(card,{language,finish,quantity:1});
}
