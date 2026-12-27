// Two versions of one card in a section: the editor counts and changes only the version that was opened.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const none=()=>{};
const c={state:{collection:[],editingDeck:null,editingDeckEntry:null},cardScryfallId:x=>x?.scryfallId||x?.id||'',deckCardSnapshot:x=>({scryfallId:x.scryfallId||x.id,oracleId:'O',set:x.set,collectorNumber:x.collector_number||x.collectorNumber}),
  isCommanderDeck:()=>false,scheduleDeckTextSave:none,autoSaveEditingDeck:none,renderDeckEntryEditor:none,renderDeckEditor:none,renderDeckEntryVariantGallery:none,showToast:none,
  els:{deckEntryVariantDialog:{open:false},deckEntryDialog:{showModal:none}},$:()=>({})};
vm.createContext(c);
vm.runInContext(pick('function cardForDeckEntry(','function ownedQuantityForEntry(')+pick('function deckEntryMatchesCard(','// Which decks use a card')+pick('function currentDeckEntry()','function deckEntryCurrentCard()')+pick('// 変える枚数','// The Japanese image swap runs only')+pick('function setDeckEntrySectionQuantity(','function setDeckEntryQuantity('),c);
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
console.log('PASS: each version of a card in a deck keeps its own count.');
