// Collection import (Mythic Tools and other CSVs, plain lists), what it does to owned lots, and export.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const c={TextDecoder,isJapanese:x=>/[ぁ-んァ-ヶ一-龠]/.test(x),CARD_LANGUAGE_LABELS:new Map(['ja','en','fr','de'].map(x=>[x,x])),
  navigator:{onLine:true},waitMs:async()=>{},normalizeCardName:x=>String(x).toLowerCase(),nameOf:x=>x.printed_name||x.printedName||x.name,
  applyJpIndexToCards:x=>x,applyJpIndexToCard:x=>x,withReviewedJpImage:x=>x,reviewedJapanesePrintsFor:async()=>[],reviewedPrintMatches:()=>false,jpIndexForCard:()=>null,jpIndexAddsJapanesePrint:()=>false,
  JP_STANDALONE_NAMES:[],fetchSearchCandidates:async()=>({cards:[]}),stampedJpVariant:(print,regular)=>({...print,lang:'ja',printed_name:regular.printed_name,_sourceScryfallId:print.id}),
  cardFinishKind:x=>x.finish==='normal'?'':x.finish,defaultCardFinish:x=>x.foilOnly?'foil':'normal',preferredIndexedJapaneseName:()=>'',normalizeDisplayName:x=>x||'',localizeJapaneseFaceNames:x=>x,
  compactCard:x=>({id:`new-${x.id}`,scryfallId:x._sourceScryfallId||x.id,name:x.name,printedName:x.printed_name||x.name,set:x.set.toUpperCase(),collectorNumber:x.collector_number}),
  document:{querySelector:()=>null},$:()=>null};
vm.createContext(c);
vm.runInContext(pick('function normalizeCardCondition(','function cardTraderConditionForCard(')+pick('function stampedBasePrint(','function stampBadge(')+pick('const DECK_IMPORT_HEADINGS','function pushImportedDeckEntry(').replace('const DECK_IMPORT_SEARCH_GAP_MS = 500','const DECK_IMPORT_SEARCH_GAP_MS = 0')+pick('// Collection import and export.','function openDeck(id)')+pick('function deckExportUsesFullName(','// One line per card in deck order'),c);
const plain=value=>JSON.parse(JSON.stringify(value));
const ID=n=>`${String(n).padStart(8,'0')}-0000-0000-0000-000000000000`;
// The layout Mythic Tools writes.
const HEAD='Card Name,Set Code,Set Name,Collector Number,Rarity,Language,Quantity,Condition,Finish,Altered,Signed,Misprint,Price (USD),Price (EUR),Price (USD Foil),Price (EUR Foil),Price (USD Etched),Price (EUR Etched),Scryfall ID,Container Type,Container Name';
const row=(name,set,no,lang,n,cond,finish,id,box='bulk')=>`${name},${set},Some Set,${no},common,${lang},${n},${cond},${finish},false,false,false,0.19,0.13,0.28,0.12,0,0,${id},box,${box}`;
let r=c.parseCollectionImportText('\ufeff'+[HEAD,row('"Jace, the ""Mind"" Sculptor"','wwk','31','ja',2,'LP','foil',ID(1)),row('Opt','xln','65','en',4,'NM','nonfoil',ID(2)),row('Opt','xln','65','en',0,'NM','nonfoil',ID(2)),row('Opt','xln','65','en','x','NM','etched',ID(2))].join('\r\n'));
assert.equal(r.csv,true);
assert.deepEqual(plain(r.rows[0]),{line:2,quantity:2,name:'Jace, the "Mind" Sculptor',set:'wwk',number:'31',scryfallId:ID(1),language:'ja',finish:'foil',condition:'SP',location:'bulk'});
assert.equal(r.rows[1].finish,'normal');assert.equal(r.rows.length,2);assert.deepEqual(plain(r.skipped.map(x=>x.line)),[5]);
// ManaBox, Moxfield, and a file whose edition column holds full names.
r=c.parseCollectionImportText('Name,Set code,Set name,Collector number,Foil,Quantity,Scryfall ID,Condition,Language\nOpt,XLN,Ixalan,65,etched,3,,light_played,ja');
assert.deepEqual(plain(r.rows[0]),{line:2,quantity:3,name:'Opt',set:'xln',number:'65',scryfallId:'',language:'ja',finish:'etched',condition:'MP',location:''});
r=c.parseCollectionImportText('"Count","Name","Edition","Condition","Language","Foil","Collector Number"\n"2","Opt","xln","Lightly Played","Japanese","foil","65"\n"1","Opt","Ixalan Set","Near Mint","English","",""');
assert.deepEqual(plain(r.rows.map(x=>[x.set,x.condition,x.language,x.finish])),[['xln','SP','ja','foil'],['','NM','en','normal']]);
r=c.parseCollectionImportText('sep=;\nカード名;枚数\n稲妻;4');
assert.deepEqual(plain([r.rows[0].name,r.rows[0].quantity,r.rows[0].line,r.rows[0].finish]),['稲妻',4,3,'']);
// A plain list, where a comma in a name is no CSV.
r=c.parseCollectionImportText('4 Jace, Vryn\'s Prodigy (ORI) 60 *F*\n2 稲妻');
assert.equal(r.csv,false);assert.deepEqual(plain(r.rows.map(x=>[x.name,x.quantity,x.set,x.number,x.finish,x.language])),[["Jace, Vryn's Prodigy",4,'ori','60','foil',''],['稲妻',2,'','','','ja']]);
assert.equal(c.decodeImportFile(Uint8Array.from([0x88,0xee,0x8d,0xc8]).buffer),'稲妻','Shift_JIS');
assert.equal(c.decodeImportFile(new TextEncoder().encode('稲妻').buffer),'稲妻');
(async()=>{
  const card=(id,name,set,no,lang,extra={})=>({id,name,set,collector_number:no,lang,oracle_id:name,...extra});
  const db=[card(ID(1),'Opt','xln','65','en'),card(ID(2),'Opt','xln','65','ja',{printed_name:'選択'}),card(ID(3),'Bolt','peoe','7p','en'),card(ID(4),'Bolt','eoe','7','ja',{printed_name:'稲妻'}),card(ID(5),'Lone','abc','1','en')];
  let asked=[],down=false;
  c.fetchScryfallCollection=async ids=>{asked.push(ids.length);if(down)return{ok:false,status:500};return{ok:true,json:async()=>({data:ids.map(i=>i.id?db.find(x=>x.id===i.id):db.find(x=>x.set===i.set&&x.collector_number===i.collector_number&&x.lang==='en')).filter(Boolean)})};};
  c.fetchScryfallSearch=async q=>{const ja=/lang:ja/.test(q),hits=db.filter(x=>(q.includes(`cn:"${x.collector_number}"`)&&q.includes(`set:"${x.set}"`)||q.includes(`!"${x.name}"`))&&(x.lang==='ja')===ja);return hits.length?{ok:true,data:{data:hits}}:{ok:false,error:{status:404}};};
  const find=(rows,canceled=()=>false)=>c.findCollectionImportCards(rows.map((x,i)=>({line:i+2,quantity:1,name:'',set:'',number:'',scryfallId:'',language:'',finish:'',condition:'NM',location:'',...x})),{onProgress(){},onWait(){},isCanceled:canceled});
  let f=await find([{name:'選択',scryfallId:ID(2),language:'ja'},{name:'Opt',set:'xln',number:'65',language:'ja'},{name:'Bolt',set:'peoe',number:'7p',scryfallId:ID(3),language:'ja'},{name:'Lone',scryfallId:ID(5),language:'ja'},
    {name:'Bolt',set:'xln',number:'65',language:'en'},{name:'Nothing',language:'en'},{name:'Gone',set:'xln',number:'65',scryfallId:ID(9),language:'fr'}]);
  assert.deepEqual(plain(f.items.map(x=>[x.card.id,x.card.lang])),[[ID(2),'ja'],[ID(2),'ja'],[ID(3),'ja'],[ID(5),'en'],[ID(3),'en'],[ID(1),'en']]);
  assert.match(f.items[3].note,/日本語版の画像がなく/);assert.match(f.items[4].note,/XLN #65.*見つからず、PEOE #7p/,'a wrong number falls back to the name');
  assert.deepEqual(plain(f.failed.map(x=>[x.name,x.reason])),[['Nothing','カードが見つかりませんでした']]);
  asked=[];await find(Array.from({length:160},(_,i)=>({name:'x',scryfallId:ID(i+1),language:'fr'})).slice(0,5));assert.deepEqual(asked,[5]);
  down=true;f=await find([{name:'Opt',scryfallId:ID(1)}]);assert.equal(f.items.length,0);assert.match(f.failed[0].reason,/通信エラー/);down=false;
  assert.equal(await find([{name:'Opt',scryfallId:ID(1)}],()=>true),null);
  // Lots: topping up adds nothing the second time; adding always adds. Nothing passed in is changed.
  const item=(row,x)=>({card:x,row:{quantity:1,language:'ja',finish:'normal',condition:'NM',location:'',...row}}),opt=db[1];
  const own=[{id:'a',scryfallId:ID(1),set:'XLN',collectorNumber:'65',language:'ja',finish:'normal',condition:'NM',location:'箱',quantity:1,favorite:true},{id:'z',set:'ZZZ',collectorNumber:'1',language:'en',finish:'normal',condition:'NM',quantity:9}];
  const before=JSON.stringify(own),items=[item({quantity:2},opt),item({quantity:1,location:'bulk'},opt),item({finish:'foil'},opt)];
  let p=c.planCollectionImport(items,own,{mode:'fill',useLocation:false});
  assert.deepEqual([p.added.length,p.addedCards,p.raised,p.raisedCards,p.unchanged],[1,1,1,2,0]);
  assert.equal(p.collection.find(x=>x.id==='a').quantity,3);assert.equal(p.collection.find(x=>x.id==='a').favorite,true);assert.equal(p.collection.length,3);
  assert.equal(JSON.stringify(own),before);
  p=c.planCollectionImport(items,p.collection,{mode:'fill',useLocation:false});assert.equal(p.addedCards+p.raisedCards,0);
  p=c.planCollectionImport(items,own,{mode:'add',useLocation:false});assert.equal(p.collection.find(x=>x.id==='a').quantity,4);
  p=c.planCollectionImport(items,own,{mode:'fill',useLocation:true});assert.equal(p.added.length,3,'with places, each place is its own lot');assert.equal(p.added.find(x=>x.location==='bulk').quantity,1);
  assert.equal(c.planCollectionImport([item({finish:''},{...opt,foilOnly:true})],[],{mode:'fill'}).added[0].finish,'foil');
  // Export, and its own file read back.
  const lots=[{name:'Jace, Vryn\'s Prodigy',printedName:'ヴリンの神童、ジェイス',jpName:'ヴリンの神童、ジェイス',set:'ORI',setName:'Magic Origins',collectorNumber:'60',language:'ja',finish:'foil',condition:'SP',quantity:2,scryfallId:ID(7),location:'箱,1'},{name:'Opt',set:'XLN',collectorNumber:'65',language:'en',finish:'normal',condition:'NM',quantity:0}];
  for(const format of ['csv','manabox']){const back=c.parseCollectionImportText(c.buildCollectionExportText(lots,format));assert.equal(back.rows.length,1);assert.deepEqual(plain(back.rows[0]),{line:2,quantity:2,name:"Jace, Vryn's Prodigy",set:'ori',number:'60',scryfallId:ID(7),language:'ja',finish:'foil',condition:'SP',location:format==='csv'?'箱,1':''});}
  assert.equal(c.buildCollectionExportText(lots,'text'),"2 Jace, Vryn's Prodigy (ORI) 60 *F*");
  assert.equal(c.buildCollectionExportText(lots,'text-ja'),'2 ヴリンの神童、ジェイス');
  assert.equal(c.buildCollectionExportText([],'csv'),'');
  console.log('PASS: collections are imported from Mythic Tools and other files, and exported.');
})().catch(error=>{console.error(error);process.exit(1);});
