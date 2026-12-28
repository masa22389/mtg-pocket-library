// Two versions of one card in a section: the editor counts and changes only the version that was opened.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const none=()=>{},nodes={};
const c={state:{collection:[],editingDeck:null,editingDeckEntry:null},cardScryfallId:x=>x?.scryfallId||x?.id||'',deckCardSnapshot:x=>({scryfallId:x.scryfallId||x.id,oracleId:'O',set:x.set,collectorNumber:x.collector_number||x.collectorNumber}),
  isCommanderDeck:()=>false,deckDisplaySections:()=>['main','side','maybe'],scheduleDeckTextSave:none,autoSaveEditingDeck:none,renderDeckEntryEditor:none,renderDeckEditor:none,renderDeckEntryVariantGallery:none,showToast:none,sectionLabel:x=>x,localizedImageAttrs:()=>'',imageOf:x=>x?.image,esc:String,
  els:{deckEntryVariantDialog:{open:false},deckEntryDialog:{showModal:none}},$:s=>nodes[s]||={close(){this.open=false;},showModal(){this.open=true;}}};
vm.createContext(c);
vm.runInContext(pick('function cardForDeckEntry(','function ownedQuantityForEntry(')+pick('function deckEntryMatchesCard(','// Which decks use a card')+pick('function currentDeckEntry()','function deckEntryCurrentCard()')+pick('// Picking another version asks','// The Japanese image swap runs only')+pick('function setDeckEntrySectionQuantity(','function setDeckEntryQuantity('),c);
const print=(id,set)=>({scryfallId:id,oracleId:'O',set,collectorNumber:'1'});
const load=()=>{c.state.collection=[];c.state.editingDeck={entries:[{cardId:'scryfall-new',section:'side',quantity:4,card:print('new','OTP')},{cardId:'scryfall-old',section:'side',quantity:1,card:print('old','NPH')}]};};
const now=()=>c.state.editingDeck.entries.map(e=>`${e.section}:${e.card.scryfallId}x${e.quantity}`).join(' ');
load();c.state.editingDeckEntry={cardId:'scryfall-old',section:'side'};
c.adjustDeckEntrySectionQuantity('side',1);assert.equal(now(),'side:newx4 side:oldx2','＋ raises the opened version, not the first one');
c.adjustDeckEntrySectionQuantity('side',-2);assert.equal(now(),'side:newx4');
assert.equal(c.currentDeckEntry(),null,'an emptied version does not turn into its neighbor');
c.adjustDeckEntrySectionQuantity('side',2);assert.equal(now(),'side:newx4 side:oldx2');
c.adjustDeckEntrySectionQuantity('main',1);assert.equal(now(),'side:newx4 side:oldx2 main:oldx1');
// An owned card opens its own version; the same print under another ID still counts as the same.
load();c.state.collection=[{id:'lot',...print('third','2X2')},{id:'lot2',...print('old','NPH')}];
c.openOwnedDeckCardEditor('lot');assert.equal(c.state.editingDeckEntry.cardId,'lot');assert.equal(c.deckEntryForCurrentCardSection('side'),null);
c.adjustDeckEntrySectionQuantity('side',2);assert.equal(now(),'side:newx4 side:oldx1 side:thirdx2');
c.openOwnedDeckCardEditor('lot2');assert.equal(c.state.editingDeckEntry.cardId,'scryfall-old');
// Only some copies change their picture.
load();c.state.editingDeckEntry={cardId:'scryfall-new',section:'side'};
c.replaceDeckEntryVariant({id:'x',set:'SOA',collector_number:'9'},undefined,1);assert.equal(now(),'side:newx3 side:xx1 side:oldx1');assert.equal(c.state.editingDeckEntry.cardId,'scryfall-x');
c.state.editingDeckEntry={cardId:'scryfall-new',section:'side'};
c.replaceDeckEntryVariant({id:'old',set:'NPH',collector_number:'1'},undefined,2);assert.equal(now(),'side:newx1 side:xx1 side:oldx3','joins a version already there');
load();c.state.editingDeckEntry={cardId:'scryfall-new',section:'side'};
c.replaceDeckEntryVariant({id:'x',set:'SOA',collector_number:'9'});assert.equal(now(),'side:xx4 side:oldx1','all copies by default');
// Picking a version asks first: the copies there can stay, with the new version beside them.
const pickNew=()=>{load();c.state.editingDeckEntry={cardId:'scryfall-new',section:'side'};c.chooseDeckEntryVariant({id:'x',set:'SOA',collector_number:'9'});};
pickNew();assert.equal(now(),'side:newx4 side:oldx1','nothing changes until answered');assert.equal(nodes['#deckVariantUseDialog'].open,true);
c.finishDeckVariantChoice('keep');assert.equal(now(),'side:newx4 side:oldx1','keeping the old copies adds nothing by itself');
assert.deepEqual(['main','side','maybe'].map(s=>c.deckEntryForCurrentCardSection(s)),[null,null,null],'the picked version starts at 0 everywhere');
for(let i=0;i<3;i++)c.adjustDeckEntrySectionQuantity('side',1);assert.equal(now(),'side:newx4 side:xx3 side:oldx1','only the side deck gets it, beside the old one');
pickNew();c.finishDeckVariantChoice('keep');c.adjustDeckEntrySectionQuantity('main',2);assert.equal(now(),'side:newx4 side:oldx1 main:xx2');
pickNew();c.finishDeckVariantChoice('keep');c.chooseDeckEntryVariant({id:'y',set:'2X2',collector_number:'3'});assert.equal(now(),'side:newx4 side:oldx1');c.adjustDeckEntrySectionQuantity('side',1);assert.equal(now(),'side:newx4 side:yx1 side:oldx1','another pick while still at 0 just swaps the picture');
load();c.state.editingDeckEntry={cardId:'scryfall-new',section:'side'};c.chooseDeckEntryVariant({id:'old',set:'NPH',collector_number:'1'});c.finishDeckVariantChoice('keep');assert.equal(c.deckEntryForCurrentCardSection('side').quantity,1,'a version already there keeps its count');
load();c.state.editingDeck.entries.push({cardId:'scryfall-new',section:'main',quantity:2,card:print('new','OTP')});c.state.editingDeckEntry={cardId:'scryfall-new',section:'side'};c.chooseDeckEntryVariant({id:'x',set:'SOA',collector_number:'9'});assert.match(nodes['#deckVariantAll'].textContent,/6枚とも/);
pickNew();c.finishDeckVariantChoice('all');assert.equal(now(),'side:xx4 side:oldx1');
pickNew();nodes['#deckVariantSomeAmount'].value='3';c.finishDeckVariantChoice('some');assert.equal(now(),'side:newx1 side:xx3 side:oldx1');
// Tapping the version already open goes back to the card: no question, nothing changed.
{
  const picker=c.els.deckEntryVariantDialog;picker.close=()=>{picker.open=false;};
  load();c.state.editingDeckEntry={cardId:'scryfall-new',section:'side'};picker.open=true;nodes['#deckVariantUseDialog'].open=false;
  c.chooseDeckEntryVariant({id:'new',set:'OTP',collector_number:'1'});
  assert.equal(picker.open,false);assert.equal(nodes['#deckVariantUseDialog'].open,false);assert.equal(now(),'side:newx4 side:oldx1');
  const v={cardScryfallId:c.cardScryfallId,cardLanguage:x=>x.lang||x.language||'',shown:{id:'lot',scryfallId:'new',language:'ja'},deckEntryCurrentCard:()=>v.shown};
  vm.createContext(v);vm.runInContext(pick('function isShownDeckVersion(','// Picking another version asks'),v);
  assert.equal(v.isShownDeckVersion({id:'new',lang:'ja'}),true,'copies taken from the collection are the same version');
  assert.equal(v.isShownDeckVersion({id:'new',lang:'en'}),false,'another language is a change');
  assert.equal(v.isShownDeckVersion({id:'old',lang:'ja'}),false);
  assert(code.includes('if (isShownDeckVersion(card)) els.deckEntryVariantDialog.close();'));
}
// 不足 is each section's own: owned copies fill the main deck first.
vm.runInContext(pick('function isSameDeckCard(','function deckQuantityForEntry(')+pick('function ownedQuantityForEntry(','function deckEntryMatchesCard(')+pick('// What one entry itself lacks','function deckMissingGroups('),Object.assign(c,{isDeckBuildSection:x=>x!=='maybe'}));
c.state.editingDeck={entries:[{cardId:'scryfall-x',section:'side',quantity:3,card:print('x','ONE')},{cardId:'scryfall-x',section:'main',quantity:1,card:print('x','ONE')}]};
const short=()=>c.state.editingDeck.entries.map(e=>c.deckEntryShortage(e)).join();
c.state.collection=[];assert.equal(short(),'3,1');
c.state.collection=[{id:'l',scryfallId:'x',quantity:2}];assert.equal(short(),'2,0');
c.state.collection[0].quantity=9;assert.equal(short(),'0,0');
console.log('PASS: each version of a card in a deck keeps its own count.');
