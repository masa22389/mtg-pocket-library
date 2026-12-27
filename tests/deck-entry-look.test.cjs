// 仕様 and 状態 chosen for a deck's copies: all or some of them, counted apart, and used for tiles, price and owned copies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>{const start=code.indexOf(from),end=code.indexOf(to,start);assert.ok(start>=0&&end>start,from);return code.slice(start,end);};
const none=()=>{},nodes={};
const c={state:{collection:[],deckDisplayMode:'split',editingDeck:null,editingDeckEntry:null,defaultCardLanguage:'ja'},DECK_LEND_SECTIONS:['commander','main','side'],cardScryfallId:x=>x?.scryfallId||x?.id||'',nameOf:x=>x.name||'',imageOf:x=>x?.image||'',
  isCommanderDeck:()=>false,scheduleDeckTextSave:none,autoSaveEditingDeck:none,renderDeckEntryEditor:none,renderDeckEditor:none,renderDeckEntryVariantGallery:none,showToast:none,sectionLabel:x=>x,localizedImageAttrs:()=>'',esc:String,isDeckBuildSection:x=>x!=='maybe',
  prices:{},els:{deckEntryVariantDialog:{open:false},deckEntryDialog:{showModal:none}},$:s=>nodes[s]||={close(){this.open=false;},showModal(){this.open=true;}}};
c.unitReferencePriceOf=x=>c.prices[`${x.finish}|${x.condition}`]??null;
vm.createContext(c);
vm.runInContext(pick('function normalizeCardCondition(','function cardFinishBadge(').replace(/[\s\S]*?(?=function normalizeCardCondition)/,'')+pick('function cardIsFoilOnly(','function cardTraderFoilForCard(')+pick('function deckLentKey(','// 使用中カード')+pick('function deckCardSnapshot(','// Deck export:')+pick('function cardForDeckEntry(','function ownedQuantityForEntry(')+pick('function deckEntryMatchesCard(','// Which decks use a card')
  +pick('function priceCardForDeckEntry(','function deckReferencePrice(')+pick('function deckEntryDisplayParts(','// The display parts of one entry')+pick('function currentDeckEntry()','let copyDeckCard')+pick('// Picking another version asks','// The Japanese image swap runs only')+pick('function setDeckEntrySectionQuantity(','function setDeckEntryQuantity('),c);
const print=(id='p',extra={})=>({scryfallId:id,oracleId:'O',name:'Opt',set:'XLN',collectorNumber:'65',language:'ja',...extra});
const load=(entries,collection=[])=>{c.state.collection=collection;c.state.editingDeck={entries:entries.map(([section,quantity,cardId='scryfall-p'])=>({cardId,section,quantity,card:print()}))};c.state.editingDeckEntry={cardId:c.state.editingDeck.entries[0].cardId,section:entries[0][0]};};
const now=()=>c.state.editingDeck.entries.map(e=>`${e.section}:${e.card.look||'-'}x${e.quantity}`).join(' ');
const parts=(mode='split')=>[...c.deckEntryDisplayParts(c.state.editingDeck.entries,mode).values()].flat().map(p=>`${c.cardFinishKind(p.card)||'normal'}x${p.quantity}/${p.missing}`).join(' ');
// One copy changes at once; the other field takes what is shown.
load([['main',1]]);c.chooseDeckLook('finish','foil');assert.equal(now(),'main:foil|NMx1');assert.equal(c.state.editingDeck.entries[0].card.finish,'foil');
c.chooseDeckLook('condition','SP');assert.equal(now(),'main:foil|NMx1','a chosen look is not overwritten without asking');c.finishDeckLookChoice('all');assert.equal(now(),'main:foil|SPx1');assert.equal(c.currentDeckEntry().quantity,1);
c.chooseDeckLook('condition','');assert.equal(now(),'main:-x1');assert.equal(c.state.editingDeck.entries[0].cardId,'scryfall-p');assert.equal('finish' in c.state.editingDeck.entries[0].card,false);
// Several copies ask; some of one section, then all of the rest join it.
load([['main',4],['side',2]]);c.chooseDeckLook('finish','foil');assert.equal(now(),'main:-x4 side:-x2','nothing changes until answered');assert.equal(nodes['#deckLookUseDialog'].open,true);
nodes['#deckLookSomeAmount'].value='main|1';c.finishDeckLookChoice('some');assert.equal(now(),'main:-x3 main:foil|NMx1 side:-x2');
assert.equal(c.deckEntryForCurrentCardSection('side'),null,'the other copies are counted apart');
c.adjustDeckEntrySectionQuantity('main',1);assert.equal(now(),'main:-x3 main:foil|NMx2 side:-x2');
c.state.editingDeckEntry={cardId:'scryfall-p',section:'main'};assert.equal(c.deckEntryForCurrentCardSection('main').quantity,3);
nodes['#deckLookSomeAmount'].value='';c.chooseDeckLook('finish','foil');c.finishDeckLookChoice('all');assert.equal(now(),'main:foil|NMx5 side:foil|NMx2');
// Foil first, then Etched beside it: both stay, one each; the same look again joins its entry.
load([['main',1]]);c.chooseDeckLook('finish','foil');c.chooseDeckLook('finish','etched');assert.equal(nodes['#deckLookUseDialog'].open,true);
nodes['#deckLookAddAmount'].value='main|1';c.finishDeckLookChoice('add');assert.equal(now(),'main:foil|NMx1 main:etched|NMx1');assert.equal(parts(),'foilx1/null etchedx1/null');
assert.equal(c.shownDeckLook(),'etched|NM','the new copies are the open ones');
c.chooseDeckLook('finish','foil');nodes['#deckLookAddAmount'].value='side|2';c.finishDeckLookChoice('add');assert.equal(now(),'main:foil|NMx1 main:etched|NMx1 side:foil|NMx2');
c.state.editingDeckEntry={cardId:c.state.editingDeck.entries[1].cardId,section:'main'};c.chooseDeckLook('finish','foil');nodes['#deckLookAddAmount'].value='main|1';c.finishDeckLookChoice('add');assert.equal(now(),'main:foil|NMx2 main:etched|NMx1 side:foil|NMx2');
// Closing the question changes nothing.
load([['main',2]]);c.chooseDeckLook('finish','etched');nodes['#deckLookUseDialog'].open=false;assert.equal(now(),'main:-x2');
// An entry tied to an owned lot, and lent copies of a 型崩れ deck.
load([['main',1,'lot']],[{id:'lot',...print(),finish:'foil',condition:'LP',quantity:1}]);c.state.editingDeck.broken=true;c.state.editingDeck.lent={'main\nlot':1};
assert.equal(c.shownDeckLook(),'foil|SP');c.chooseDeckLook('condition','HP');assert.equal(now(),'main:foil|HPx1');assert.equal(c.deckLentQuantity(c.state.editingDeck,c.currentDeckEntry()),1);
c.chooseDeckLook('finish','');assert.equal(c.state.editingDeck.entries[0].cardId,'lot');assert.equal(c.deckLentQuantity(c.state.editingDeck,c.currentDeckEntry()),1);
// Tiles: chosen copies take the owned copies like them first, and show the chosen 仕様 in both views.
const owned=[{id:'n',...print(),finish:'normal',condition:'NM',quantity:3},{id:'f',...print(),finish:'foil',condition:'NM',quantity:1}];
load([['main',3],['side',1]],owned);c.state.editingDeckEntry.section='side';c.applyDeckLook('foil|NM','side',0);assert.equal(parts(),'normalx3/0 foilx1/0');
load([['main',2]],owned);c.applyDeckLook('etched|NM');assert.equal(parts(),'etchedx2/0');assert.equal(parts('merged'),'etchedx2/null');
load([['main',5]],owned);c.applyDeckLook('foil|NM');assert.equal(parts(),'foilx5/1','short by print, as before');
load([['main',4]],owned);assert.equal(parts(),'normalx3/0 foilx1/0','without a choice nothing changes');
// Price of the chosen 仕様; another 状態 of it stands in when there is no price.
load([['main',1]],owned);c.applyDeckLook('foil|NM');const price=()=>c.priceCardForDeckEntry(c.state.editingDeck.entries[0]);
assert.equal(price().id,'f');c.applyDeckLook('foil|SP');assert.equal(price().id,'f');c.prices['foil|SP']=300;assert.equal(price().condition,'SP');assert.equal(price().id,undefined);
c.applyDeckLook('etched|NM');assert.equal(price().finish,'etched');
// A new version keeps the choice when it was printed so.
load([['main',1]]);c.applyDeckLook('foil|SP');c.isCommanderDeck=()=>true;c.chooseDeckEntryVariant({id:'q',name:'Opt',set:'DOM',collector_number:'60',finishes:['nonfoil','foil']});
assert.equal(c.state.editingDeck.entries[0].cardId,'scryfall-q~foil|SP');assert.equal(now(),'main:foil|SPx1');
c.chooseDeckEntryVariant({id:'r',name:'Opt',set:'STA',collector_number:'19',finishes:['nonfoil']});assert.equal(now(),'main:normal|SPx1');
// A version still at 0 copies: the choice waits for ＋.
load([['main',2]]);c.openDeckEntryVariantDraft({id:'q',name:'Opt',set:'DOM',collector_number:'60'},'scryfall-q');c.chooseDeckLook('finish','foil');assert.equal(now(),'main:-x2');
c.adjustDeckEntrySectionQuantity('side',1);assert.equal(now(),'main:-x2 side:foil|NMx1');
// Mythic Tools' 状態 codes.
const csv={};vm.createContext(csv);vm.runInContext(pick('function collectionCsvCondition(','// null when the text'),csv);
assert.deepEqual(['M','NM','EX','G','LP','PL','P','SP','MP','HP','Poor','DMG'].map(csv.collectionCsvCondition),['NM','NM','SP','MP','SP','HP','Poor','SP','MP','HP','Poor','Poor']);
