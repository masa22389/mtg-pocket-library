// 同名カードをまとめる: one tile per name, a chosen front card, and moves that keep a group together.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const none=()=>'';
const c={state:{deckDisplayMode:'split',deckSameName:'grouped',deckCardLayout:'tile',collection:[],editingDeck:null},deckDragState:null,deckReorderSelection:null,deckReorderMode:false,
  esc:String,nameOf:x=>x.name,normalizeCardName:x=>String(x).toLowerCase(),cardFinishKind:none,cardFinishClass:none,cardFinishBadge:none,stampBadge:none,localizedImageAttrs:none,sectionLabel:x=>x,
  cardForDeckEntry:e=>e.card,missingQuantityForEntry:e=>e.quantity+(e.cardId==='f1'?2:0),deckLentQuantity:()=>0,deckLentTotal:()=>0,autoSaveEditingDeck:none,renderDeckEditor:none,renderDeckEntryEditor:none,showToast:none,currentDeckEntry:()=>c.now};
vm.createContext(c);
vm.runInContext(pick('function deckEntryDisplayParts(','function updateDeckLayoutSwitch(')+pick('// 同名カードをまとめる','function endDeckDrag()')+pick('function moveCurrentDeckEntry(','function addDeckEntry('),c);
const e=(cardId,oracleId,quantity=1,section='main')=>({cardId,section,quantity,card:{oracleId,name:oracleId,image:`${cardId}.jpg`}});
const load=()=>{c.state.editingDeck={entries:[e('a','A',4),e('f1','F'),e('b','B',4),e('f2','F'),e('f3','F',4),e('s','F',2,'side')]};};
const order=()=>c.state.editingDeck.entries.map(x=>x.cardId).join(' ');
const html=section=>c.renderDeckSection(section,c.state.editingDeck.entries.filter(x=>x.section===section));
const tiles=section=>[...html(section).matchAll(/deck-content-card[^>]*data-card-id="(\w+)"/g)].map(m=>m[1]).join(' ');
load();
assert.equal(tiles('main'),'a f1 b');
assert.equal(tiles('side'),'s','sections are grouped apart');
assert.match(html('main'),/f1\.jpg.*?deck-card-quantity[^>]*>6<.*?>3種<.*?不足 6/s,'the tile holds the totals, and is never short of more cards than it has');
c.openDeckGroup('main|F');
assert.equal(tiles('main'),'a f1 f2 f3 b');
assert.equal(html('main').match(/data-open-group="main\|F"/g).length,3);
assert.equal(html('main').match(/<button/g).length,5,'only cards stand among the cards');
// One button outside the cards closes every open group, and shows only while one is open.
const closer={},area=()=>({querySelectorAll:q=>q==='[data-open-group]'?[...(html('main')+html('side')).matchAll(/data-open-group="([^"]+)"/g)].map(m=>({dataset:{openGroup:m[1]}})):[]});
c.$=()=>closer;c.els={get deckCards(){return area();},deckDialog:{querySelector:()=>({getBoundingClientRect:()=>({top:0})})}};
c.updateDeckGroupsClose();assert.equal(closer.hidden,false);
c.closeDeckGroups();c.updateDeckGroupsClose();assert.equal(closer.hidden,true);
assert.equal(tiles('main'),'a f1 b');
// The front card can be chosen, and stays first.
c.now=c.state.editingDeck.entries[4];c.setDeckGroupFront();
assert.equal(tiles('main'),'a f3 b');
c.now=c.state.editingDeck.entries[1];c.setDeckGroupFront();
assert.deepEqual(c.state.editingDeck.entries.filter(x=>x.front).map(x=>x.cardId),['f1'],'only one front card');
// A group moves as one, in both directions, and the side deck is untouched.
load();assert.equal(c.reorderDeckEntryWithinSection('main','f1','b'),true);assert.equal(order(),'a b f1 f2 f3 s');
assert.equal(c.reorderDeckEntryWithinSection('main','b','a'),true);assert.equal(order(),'b a f1 f2 f3 s');
assert.equal(c.reorderDeckEntryWithinSection('main','f1','f2'),false);
c.now=c.state.editingDeck.entries[4];c.moveCurrentDeckEntry(-1);assert.equal(order(),'b a f1 f3 f2 s');
c.moveCurrentDeckEntry(-1);assert.equal(order(),'b f1 f3 f2 a s','past the front card, the group moves');
// The separate view and its moves stay as they were.
c.state.deckSameName='separate';load();
assert.equal(tiles('main'),'a f1 b f2 f3');
c.reorderDeckEntryWithinSection('main','f1','b');assert.equal(order(),'a b f1 f2 f3 s');
c.now=c.state.editingDeck.entries[0];c.moveCurrentDeckEntry(1);assert.equal(order(),'b a f1 f2 f3 s');
assert.match(code,/getItem\(KEYS\.deckSameName\) === "grouped" \? "grouped" : "separate"/,'separate is the default');
console.log('PASS: cards of one name share a tile, open sideways and move together.');
