// Image lookup never changes a card's identity, printing, language or ownership.
((root) => {
  function createCardImages({fetcher = (...args) => fetch(...args), indexUrl, cacheStorage = root.caches, now = Date.now, manifestUrl} = {}) {
    const memory = new Map(), pending = new Map();
    let indexPromise, manifestPromise;const buckets=new Map();
    if(!manifestUrl&&/^https?:/.test(indexUrl||''))manifestUrl=new URL('./japanese-image-manifest.json',indexUrl).href;
    let tail = Promise.resolve();
    const trusted = value => { try { const u = new URL(value); return u.protocol === 'https:' && (['cards.scryfall.io','mtg-jp.com','media.wizards.com','gatherer-static.wizards.com','files.hareruyamtg.com','cardshop-serra.com'].includes(u.hostname) || (u.hostname==='makeshop-multi-images.akamaized.net'&&u.pathname.startsWith('/blackfrog/itemimages/')) || (u.hostname==='cdn.shopify.com'&&u.pathname.startsWith('/s/files/1/0672/8302/6038/'))); } catch { return false; } };
    function displayImage(card, face = 0) {
      const native = face ? card?.card_faces?.[face]?.image_uris?.normal || card?.backImage || '' : card?.image_uris?.normal || card?.card_faces?.[0]?.image_uris?.normal || card?.image || '';
      const japanese = String(card?.lang || card?.language || '').toLowerCase() === 'ja' && card?._jpImageExact;
      return (japanese ? (face ? card?.jpImages?.back : card?.jpImage || card?.jpImages?.normal) : '') || native;
    }
    async function index() {
      if (!indexPromise) indexPromise = fetcher(indexUrl).then(r => {if (!r.ok) throw Error('image index'); return r.json();}).catch(() => {indexPromise = null; return {};});
      return indexPromise;
    }
    const numberKey=value=>String(value).replace(/^0+(?=\d)/,'').toLowerCase();
    async function setIndex(set) {
      if(!manifestUrl)return {};
      if(!manifestPromise)manifestPromise=(async()=>{
        const cache=await cacheStorage?.open('mtg-japanese-image-buckets-v1');
        try{const response=await fetcher(manifestUrl,{cache:'no-cache'});if(!response.ok)throw Error('manifest');const copy=response.clone(),manifest=await response.json();if(manifest.version!==1||!manifest.sets)throw Error('manifest format');try{await cache?.put(manifestUrl,copy);}catch{}return manifest;}
        catch{const saved=await cache?.match(manifestUrl);if(saved)return await saved.json();throw Error('image manifest unavailable');}
      })().catch(()=>{manifestPromise=null;return {sets:{}};});
      if(!buckets.has(set))buckets.set(set,(async()=>{
        const manifest=await manifestPromise,entry=manifest.sets?.[set];if(!entry){buckets.delete(set);return {};}
        const url=new URL(entry.path,manifestUrl);if(url.origin!==new URL(manifestUrl).origin||!url.pathname.endsWith('/japanese-image-sets/set-'+set+'.json')||entry.bytes>4000000||!/^[a-f0-9]{64}$/.test(entry.sha256))return {};
        url.searchParams.set('sha',entry.sha256);const cache=await cacheStorage?.open('mtg-japanese-image-buckets-v1');let response=await cache?.match(url.href);
        if(!response){response=await fetcher(url.href);if(!response.ok)throw Error('set images');}
        const bytes=await response.clone().arrayBuffer();if(bytes.byteLength!==entry.bytes)throw Error('set image bytes');
        const digest=[...new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');if(digest!==entry.sha256)throw Error('set image checksum');
        const result=await response.clone().json();try{await cache?.put(url.href,response);const keys=await cache?.keys();const sets=keys.filter(k=>String(k.url||k)!==manifestUrl);for(const old of sets.slice(0,Math.max(0,sets.length-80)))await cache.delete(old);}catch{}return result;
      })().catch(()=>{buckets.delete(set);return {};}));
      return buckets.get(set);
    }
    async function cached(key) {
      if (memory.has(key) && memory.get(key).expires > now()) return memory.get(key).value;
      try {const response = await (await cacheStorage?.open('mtg-card-image-metadata-v5'))?.match(key); if (response) {const record = await response.json(); if (record.expires > now()) {memory.set(key,record); return record.value;}}} catch {}
      return null;
    }
    async function remember(key,value,days) {
      const record = {value,expires:now()+days*86400000}; memory.set(key,record);
      try {const cache = await cacheStorage?.open('mtg-card-image-metadata-v5'); if (cache) {await cache.put(key,new Response(JSON.stringify(record))); const keys = await cache.keys(); for (const old of keys.slice(0,Math.max(0,keys.length-1000))) await cache.delete(old);}} catch {}
      return value;
    }
    function validCard(card, request) {
      const ids = [card?.oracle_id,...(card?.card_faces || []).map(f => f.oracle_id)];
      return card?.lang === request.language && String(card.set).toLowerCase() === request.set && String(card.collector_number) === request.number && (!request.oracleId || ids.includes(request.oracleId));
    }
    async function lookup(request) {
      const {set,number,language,oracleId,face} = request;
      const key = `https://mtg-pocket.invalid/card-image/${encodeURIComponent(set)}/${encodeURIComponent(number)}/${language}/${face}?oracle=${encodeURIComponent(oracleId)}`;
      // Japanese pictures check the local image data first, so a corrected record replaces a remembered URL at once.
      const saved = await cached(key); if (saved?.url && language !== 'ja') return saved;
      if (language === 'ja') {
        const baseline = (await index())[set+':'+number];
        const known = baseline&&baseline.source!=='scryfall-ja'?baseline:(await setIndex(set))[numberKey(number)];
        const url = face ? known?.images?.back : known?.images?.normal;
        if (url && trusted(url) && known.source !== 'scryfall-ja' && known.set===set && numberKey(known.number)===numberKey(number) && (!known.language||known.language==='ja') && (!oracleId || known.oracleId === oracleId)) return saved?.url === url ? saved : remember(key,{url,language:'ja',source:known.source,fallback:false},7);
      }
      // A previous negative result must not hide a newly supplied local image.
      if(saved)return saved;
      // One in-flight API request, with a minimum gap. Only visible images request metadata.
      const operation = tail.then(async () => {
        const started = Date.now();
        try {
          const response = await fetcher(`https://api.scryfall.com/cards/${encodeURIComponent(set)}/${encodeURIComponent(number)}/${language}`,{signal:AbortSignal.timeout(8000)});
          if (response.status === 404) return remember(key,{url:'',language,reason:'not-available'},1);
          if (!response.ok) throw Error('image metadata');
          const card = await response.json();
          if (!validCard(card,request)) return {url:'',language,reason:'printing-mismatch'};
          const url = ['placeholder','missing'].includes(card.image_status) ? '' : displayImage(card,face);
          return remember(key,{url:trusted(url)?url:'',language,source:'scryfall',fallback:false,reason:url?'':'image-missing'},url?7:1);
        } finally {await new Promise(resolve => setTimeout(resolve,Math.max(0,120-(Date.now()-started))));}
      });
      tail = operation.catch(() => {});
      return operation;
    }
    async function resolve({set,number,language='ja',oracleId='',face=0,fallbackUrl=''}) {
      const request = {set:String(set || '').toLowerCase(),number:String(number ?? ''),language,oracleId,face};
      if (!request.set || !request.number || !['ja','en'].includes(language)) return {url:fallbackUrl,fallback:true,reason:'printing-unselected'};
      const key = JSON.stringify(request);
      if (!pending.has(key)) pending.set(key,lookup(request).catch(() => ({url:'',language,reason:'unavailable'})).finally(() => pending.delete(key)));
      const result = await pending.get(key);
      return result.url ? result : {...result,url:fallbackUrl,fallback:true};
    }
    // A Japanese request keeps the English placeholder out of sight until the Japanese picture has loaded.
    // If that takes longer than JAPANESE_WAIT_MS after the image comes into view, the placeholder shows (never a long blank).
    const JAPANESE_WAIT_MS = 1500;
    // Scryfall adds a ?timestamp to the same picture; it is already showing, so it is not loaded again.
    const samePicture = (a,b) => {try {const x = new URL(a),y = new URL(b);return x.origin === y.origin && x.pathname === y.pathname;} catch {return a === b;}};
    function bind(image,request,onResult) {
      let canceled = false,observer,waiting = false,timer;
      const reveal = () => {clearTimeout(timer);waiting = false;if (!canceled) image.style.visibility = 'visible';};
      if (request.language === 'ja') {waiting = true;image.style.visibility = 'hidden';}
      const run = async () => {
        observer?.disconnect();
        if (waiting) timer = setTimeout(reveal,JAPANESE_WAIT_MS);
        const result = await resolve(request);
        if (canceled || !image.isConnected) return;
        const fallback = request.fallbackUrl || '';
        image.onerror = () => {if (canceled) return; image.onerror = null; if (fallback && image.src !== fallback) {image.src = fallback; reveal(); onResult?.({...result,fallback:true,reason:'image-load-failed'});} else {clearTimeout(timer); waiting = false; image.style.visibility='hidden'; onResult?.({...result,fallback:true,reason:'image-load-failed'});}};
        if (result.url && !samePicture(image.src,result.url)) {image.hidden=false;image.addEventListener('load',reveal,{once:true});image.src = result.url;}
        else {if (result.url) image.hidden=false; reveal();}
        onResult?.(result);
      };
      if (typeof IntersectionObserver === 'function') {observer = new IntersectionObserver(entries => {if (entries.some(e => e.isIntersecting)) run();}); observer.observe(image);} else run();
      return () => {canceled=true;observer?.disconnect();clearTimeout(timer);if (waiting) {waiting = false;image.style.visibility = '';}};
    }
    function observe(document) {
      const bound=new Map();
      const scan=()=>{
        for(const [image,entry] of bound)if(!image.isConnected||!image.hasAttribute('data-japanese-image')){entry.cancel();bound.delete(image);}
        for(const image of document.querySelectorAll('img[data-japanese-image]')) {
          const attribute=image.getAttribute('data-japanese-image');if(bound.get(image)?.attribute===attribute)continue;
          bound.get(image)?.cancel();
          let request;try{request=JSON.parse(attribute);}catch{continue;}
          const cancel=bind(image,request,result=>{
            const failure=result.reason==='image-load-failed'?'日本語画像の読み込みに失敗しました':result.reason==='unavailable'?'日本語画像を確認できません（通信または索引の読み込みエラー）':'この収録版の日本語画像は未取得です';
            image.title=result.fallback?failure:'この収録版の日本語画像';
            const pictures=image.closest('.card-detail-images');if(!pictures)return;
            let note=pictures.nextElementSibling;
            if(!note?.classList.contains('localized-image-note')){note=document.createElement('small');note.className='localized-image-note';pictures.after(note);}
            note.textContent=result.fallback?failure:'';
            note.hidden=!note.textContent;
          });bound.set(image,{attribute,cancel});
        }
      };
      // Rendering a long list fires many mutations at once: scan the page once per frame, not once per mutation.
      let scanQueued=false;
      const nextFrame=root.requestAnimationFrame?callback=>root.requestAnimationFrame(callback):callback=>setTimeout(callback,16);
      const queueScan=()=>{if(scanQueued)return;scanQueued=true;nextFrame(()=>{scanQueued=false;scan();});};
      const observer=new MutationObserver(queueScan);
      observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-japanese-image']});scan();
      return ()=>observer.disconnect();
    }
    // Japanese printings known only from reviewed shop images (Scryfall lists them in English only, e.g. store and box promos).
    async function reviewedJapanesePrints(oracleId) {
      if (!oracleId) return [];
      return Object.values(await index()).filter(r => r?.oracleId === oracleId && r.source === 'verified-print-image' && (!r.language || r.language === 'ja') && trusted(r.images?.normal || '')).map(r => ({set:String(r.set),number:String(r.number),url:r.images.normal,printedName:r.printedName || ''}));
    }
    return {displayImage,resolve,bind,validCard,observe,reviewedJapanesePrints};
  }
  root.createMtgCardImages = createCardImages;
  const script = root.document?.currentScript;
  if (script) root.MtgCardImages = createCardImages({indexUrl:new URL('./data/japanese-images.json',script.src).href});
  if (typeof module === 'object') module.exports = {createCardImages};
})(globalThis);
