// リスト view under card types, and sorting a deck by several conditions in the chosen order.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>{const start=code.indexOf(from),end=code.indexOf(to,start);assert.ok(start>=0&&end>start,from);return code.slice(start,end);};
const none=()=>'',selects=[0,1,2,3].map(()=>({value:'',dataset:{},innerHTML:''}));
const c={state:{deckDisplayMode:'split',deckSameName:'separate',deckCardLayout:'list',collection:[],editingDeck:null},deckDragState:null,deckReorderSelection:null,deckReorderMode:false,
  esc:String,nameOf:x=>x.name||'',normalizeCardName:x=>String(x).toLowerCase(),cardFinishKind:none,cardFinishClass:none,cardFinishBadge:none,stampBadge:none,localizedImageAttrs:none,sectionLabel:x=>x,
  cardForDeckEntry:e=>e.card,deckEntryShortage:()=>0,deckLentQuantity:()=>0,deckLentTotal:()=>0,autoSaveEditingDeck:none,renderDeckEditor:none,renderDeckEntryEditor:none,showToast:x=>{c.toast=x;},currentDeckEntry:()=>c.now,
  deckDisplaySections:()=>['main','side','maybe'],document:{querySelectorAll:()=>selects}};
vm.createContext(c);
vm.runInContext(pick('function deckEntryDisplayParts(','function updateDeckLayoutSwitch(')+pick('// 同名カードをまとめる','function endDeckDrag()')+pick('function deckEntrySortValue(','async function applyDeckSort(')+pick('function moveCurrentDeckEntry(','function addDeckEntry('),c);
const e=(name,typeLine,manaValue,colorIdentity,quantity=1,section='main')=>({cardId:name,section,quantity,card:{oracleId:name,name,typeLine,manaValue,colorIdentity:[...colorIdentity],image:'x'}});
const load=()=>{c.state.editingDeck={entries:[e('Island','Basic Land — Island',0,'U',4),e('Opt','Instant',1,'U',4),e('Bear','Creature — Bear',2,'G'),e('Side','Instant',1,'U',2,'side'),e('Bolt','Instant',1,'R',3),e('Ape','Creature — Ape',1,'G'),e('Relic','Artifact',1,''),e('Drake','Creature — Drake',2,'U'),e('Fall','Instant',2,'B'),e('Elk','Creature — Elk',2,'G'),e('Dryad','Land Creature — Forest Dryad',0,'G'),e('Agadeem','Sorcery // Land',3,'B'),e('Golem','Artifact Creature — Golem',3,''),e('Shrine','Enchantment Artifact',2,'W'),e('Siege','Battle — Siege // Creature',3,'R'),e('Jace','Legendary Planeswalker — Jace',3,'U'),e('Odd','',0,'')]};};
const order=(section='main')=>c.state.editingDeck.entries.filter(x=>x.section===section).map(x=>x.cardId).join(' ');
const html=(section='main')=>c.renderDeckSection(section,c.state.editingDeck.entries.filter(x=>x.section===section));
const groups=(section='main')=>[...html(section).matchAll(/deck-type-title"><span>(.*?)<\/span><b>(.*?)<\/b><\/h4>(.*?)<\/div>/gs)].map(m=>`${m[1]}${m[2]}:${[...m[3].matchAll(/data-card-id="(\w+)"/g)].map(x=>x[1])}`);
// Every type in its place, with its count; the front face and any land decide the type.
load();assert.deepEqual(groups(),['クリーチャー5枚:Bear,Ape,Drake,Elk,Golem','インスタント8枚:Opt,Bolt,Fall','ソーサリー1枚:Agadeem','エンチャント1枚:Shrine','アーティファクト1枚:Relic','バトル1枚:Siege','プレインズウォーカー1枚:Jace','土地5枚:Island,Dryad','その他1枚:Odd']);
assert.deepEqual(groups('side'),['インスタント2枚:Side'],'types without cards are left out');
assert.match(html(),/deck-list-row[^>]*data-card-id="Bolt"[^>]*>.*?quantity[^>]*>3<.*?<strong>Bolt<\/strong>.*?deck-list-color-R"><\/i><b>1<\/b>/s);
assert.equal(html().includes('<img'),false);
c.state.deckCardLayout='tile';assert.equal(html().includes('deck-type-group'),false);assert.ok(html().includes('deck-content-grid'));
// Several conditions, in order; what is left equal goes by name.
load();c.sortDeckEntries(['type','mana']);assert.equal(order(),'Ape Bear Drake Elk Golem Bolt Opt Fall Agadeem Shrine Relic Siege Jace Island Dryad Odd');assert.match(c.toast,/カードタイプ→マナ総量の順/);
load();c.sortDeckEntries(['type','mana','color','name']);assert.equal(order(),'Ape Drake Bear Elk Golem Opt Bolt Fall Agadeem Shrine Relic Siege Jace Island Dryad Odd');
load();c.sortDeckEntries(['mana','type']);assert.equal(order().split(' ').slice(0,7).join(' '),'Island Dryad Odd Ape Bolt Opt Relic');assert.equal(order('side'),'Side');
load();c.sortDeckEntries(['name']);assert.equal(order().split(' ').slice(0,3).join(' '),'Agadeem Ape Bear');
assert.deepEqual([...c.deckSortKeysOf(['mana','','x','mana','name'])],['mana','name']);assert.deepEqual([...c.deckSortKeysOf(null)],['type','mana','color','name']);
// Basic lands lead the lands (平地・島・沼・山・森), and unchecked lands are sorted after them.
const lands=()=>{c.state.editingDeck={entries:[e('Tomb','Land',0,''),e('Forest','Basic Land — Forest',0,'G'),e('Bear','Creature',2,'G'),e('Wastes','Basic Land',0,''),e('Cavern','Land',0,''),e('Snow','Basic Snow Land — Island',0,'U'),e('Ape','Creature',1,'G'),e('Plains','Basic Land — Plains',0,'W')]};};
c.state.deckCardLayout='tile';lands();c.sortDeckEntries(['type','mana','color','name']);assert.equal(order(),'Ape Bear Plains Snow Forest Wastes Cavern Tomb');
lands();c.sortDeckEntries(['name']);assert.equal(order(),'Ape Bear Cavern Forest Plains Snow Tomb Wastes','without a group of lands, plain name order');
c.state.deckCardLayout='list';lands();c.sortDeckEntries(['name']);assert.equal(groups()[1],'土地6枚:Plains,Snow,Forest,Wastes,Cavern,Tomb');
// 土地は並び替えない: the lands keep their own order, after the other cards, however often it is sorted.
for(const keys of [['type','mana','color','name'],['name'],['mana','type']])for(const layout of ['tile','list']){c.state.deckCardLayout=layout;lands();c.sortDeckEntries(keys,true);c.sortDeckEntries(keys,true);assert.equal(order(),'Ape Bear Tomb Forest Wastes Cavern Snow Plains');}
assert.match(c.toast,/土地はそのまま/);c.state.deckCardLayout='tile';
// The dialog: a condition already used elsewhere swaps places; 指定なし closes up.
const shown=()=>selects.map(x=>x.value).join(',');
c.fillDeckSortSelects(['type','mana']);assert.equal(shown(),'type,mana,,');
selects[0].value='mana';c.changeDeckSortKey(selects[0]);assert.equal(shown(),'mana,type,,');
selects[3].value='color';c.changeDeckSortKey(selects[3]);assert.equal(shown(),'mana,type,color,');
selects[1].value='';c.changeDeckSortKey(selects[1]);assert.equal(shown(),'mana,color,,');
// ↑ and ↓ in the list go to the next card of the same type.
load();c.state.deckCardLayout='list';c.now=c.state.editingDeck.entries.find(x=>x.cardId==='Bolt');c.moveCurrentDeckEntry(1);
assert.deepEqual(groups()[1],'インスタント8枚:Opt,Fall,Bolt');c.moveCurrentDeckEntry(1);assert.deepEqual(groups()[1],'インスタント8枚:Opt,Fall,Bolt');
c.moveCurrentDeckEntry(-1);c.moveCurrentDeckEntry(-1);assert.deepEqual(groups()[1],'インスタント8枚:Bolt,Opt,Fall');
// 同名カードをまとめる works in the list too.
c.state.deckSameName='grouped';c.state.editingDeck={entries:[{...e('a','Instant',1,'U',2)},{...e('b','Instant',1,'U',1)}]};c.state.editingDeck.entries[1].card.oracleId='a';
assert.deepEqual(groups(),['インスタント3枚:a']);c.openDeckGroup('main|a');assert.deepEqual(groups(),['インスタント3枚:a,b']);
