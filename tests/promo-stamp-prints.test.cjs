// プロモスタンプ版 (PEOE #201p) can be picked in Japanese, next to and apart from the regular card (EOE #201).
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const print=(set,number,lang,extra={})=>({id:`${set}-${number}-${lang}`,oracle_id:'o',name:'Ouroboroid',set,collector_number:number,lang,image_uris:{normal:`${set}-${number}-${lang}.jpg`},...extra});
let ja=[print('eoe','201','ja',{printed_name:'ウロボロイド'}),print('eoe','345','ja',{printed_name:'ウロボロイド'})];
const en=[print('eoe','201','en'),print('eoe','345','en'),print('peoe','201p','en',{prices:{usd:'37.93'}}),print('peoe','201s','en'),print('pxyz','9p','en'),print('prm','83864','en',{digital:true})];
const c={MTG_JP_CARD_INDEX:[],esc:String,prefersJapaneseDisplay:x=>x.lang==='ja'||x.language==='ja',jpIndexForCard:()=>null,jpIndexAddsJapanesePrint:()=>false,backImageOf:()=>'',
  imageOf:x=>x.image_uris?.normal||x.image,nameOf:x=>x.printed_name||x.name,cardScryfallId:x=>x._sourceScryfallId||x.scryfallId||x.id,applyJpIndexToCards:x=>x,withReviewedJpImage:x=>x,sortUnifiedPrints:x=>x,
  reviewedJapanesePrintsFor:async()=>[],sameCardPrint:(a,b)=>a.set===b.set&&a.collector_number===b.collector_number,
  fetchAllScryfallSearch:async q=>({ok:true,data:{data:q.includes('lang:ja')?ja:en}}),
  fetchScryfallSearch:async q=>({ok:true,data:{data:/set:eoe cn:"201" lang:ja/.test(q)?ja.slice(0,1):[]}})};
vm.createContext(c);
vm.runInContext(pick('function localizedImageAttrs(','function backImageOf(')+pick('function stampedJpVariant(','function withReviewedJpImage(')+pick('function withoutDigitalPrints(','function ownedCardForVariant('),c);
(async()=>{
  const list=await c.fetchPrintsForLanguage({oracle_id:'o',lang:'en'},'ja');
  const shown=list.filter(x=>!x._noLanguagePrint).map(x=>`${x.set}#${x.collector_number}`);
  assert.deepEqual([...shown],['eoe#201','peoe#201p','peoe#201s','eoe#345'],'the stamped card follows its regular card');
  assert.deepEqual([...list.filter(x=>x._noLanguagePrint).map(x=>x.collector_number)],['9p'],'others stay behind the button');
  const stamped=list[1];
  assert.equal(stamped.printed_name,'ウロボロイド');assert.equal(stamped.jpImage,'eoe-201-ja.jpg');assert.equal(stamped.prices.usd,'37.93','its own price');
  assert.equal(c.cardScryfallId(stamped),'peoe-201p-en','saved apart from the regular card');
  // Reopened from a deck, the saved card is replaced by the full record, once.
  const again=await c.fetchPrintsForLanguage({id:'peoe-201p-en',oracle_id:'o',lang:'ja',set:'peoe',collector_number:'201p'},'ja');
  assert.equal(again.filter(x=>x.collector_number==='201p').length,1);assert.equal(again.find(x=>x.collector_number==='201p').prices.usd,'37.93');
  // A saved lot looks up the regular card's Japanese picture; other cards are untouched.
  const request=x=>JSON.parse(c.localizedImageAttrs(x).match(/image="(.*)"$/)[1]);
  assert.deepEqual([request({language:'ja',set:'PEOE',collectorNumber:'201p',image:'a'}).set,request({language:'ja',set:'PEOE',collectorNumber:'201p',image:'a'}).number],['eoe','201']);
  assert.equal(request({language:'ja',set:'EOE',collectorNumber:'201',image:'a'}).set,'EOE');
  assert.match(c.stampBadge({set:'PEOE',collectorNumber:'201s'}),/プレリ/);assert.equal(c.stampName({set:'PEOE',collectorNumber:'201s'}),'プレリリース');assert.equal(c.stampBadge({set:'EOE',collectorNumber:'201'}),'');assert.match(c.stampBadge({set:'PEOE',collectorNumber:'201p'}),/プロモ/);
  assert.equal((await c.stampedJpVariantFor(en[2])).printed_name,'ウロボロイド');
  assert.equal(await c.stampedJpVariantFor(en[4]),null,'no Japanese regular card, no Japanese stamped card');
  assert.equal(await c.stampedJpVariantFor(en[0]),null);
  // Magic Online versions are left out, unless the card exists only there or one is open.
  const digital=en[5];assert.deepEqual([...c.withoutDigitalPrints(en,en[0])].map(x=>x.set).includes('prm'),false);assert.equal(c.withoutDigitalPrints(en,digital).length,en.length);assert.equal(c.withoutDigitalPrints([digital],en[0]).length,1);
  assert.equal((await c.fetchPrintsForLanguage({oracle_id:'o',lang:'en'},'en')).some(x=>x.digital),false);
  console.log('PASS: stamped promo pack cards can be picked in Japanese apart from the regular card.');
})().catch(e=>{console.error(e);process.exit(1);});
