// 所持カードから追加 lists every owned card: 50 at a time, with a button for the rest.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const pick=(from,to)=>{const start=code.indexOf(from),end=code.indexOf(to,start);assert.ok(start>=0&&end>start,from);return code.slice(start,end);};
const none=()=>{},nodes={},field=()=>({value:'',textContent:'',classList:{remove:none},setAttribute:none});
const c={state:{collection:Array.from({length:120},(_,i)=>({id:'c'+i,scryfallId:'s'+i,name:'Card '+i,quantity:1,typeLine:i<60?'Instant':'Creature'}))},document:{},requestAnimationFrame:none,
  collectionCardMatchesText:(card,query)=>!query||card.name.toLowerCase().includes(query),favoriteGroupMatch:()=>true,updateDeckOwnedFilterSummary:none,deckOwnedChoiceButton:card=>`<${card.id}>`,syncCommanderOptions:none,
  els:{deckOwnedAddDialog:{open:false,querySelector:()=>null,showModal(){this.open=true;}},deckCandidates:{innerHTML:'',contains:()=>false,querySelectorAll:()=>[]},deckCardFilter:field(),deckOwnedColor:field(),deckOwnedMana:field(),deckOwnedType:field(),deckOwnedFavoriteGroup:field(),deckOwnedAddStatus:field(),deckOwnedAdvancedPanel:{},openDeckOwnedAdvanced:field()},$:s=>nodes[s]||={}};
vm.createContext(c);vm.runInContext(pick('function groupedOwnedDeckCards(','function deckImageButton(')+pick('let deckOwnedRenderLimit','let deckSearchRenderLimit')+pick('function openDeckOwnedAddDialog(','function resetDeckSearchAddForm('),c);
const shown=()=>(c.els.deckCandidates.innerHTML.match(/<c\d+>/g)||[]).length,more=nodes['#moreDeckOwnedCards']||=({});
const next=()=>vm.runInContext('deckOwnedRenderLimit += 50; renderDeckOwnedAddDialog();',c);
c.openDeckOwnedAddDialog();assert.equal(shown(),50);assert.equal(more.hidden,false);assert.equal(more.textContent,'さらに50件表示（50 / 120件）');
next();assert.equal(shown(),100);c.renderDeckOwnedAddDialog();assert.equal(shown(),100,'adding a card keeps the rows shown');
next();assert.equal(shown(),120);assert.ok(c.els.deckCandidates.innerHTML.endsWith('<c119>'));assert.equal(more.hidden,true);
c.els.deckOwnedType.value='Instant';c.renderDeckOwnedAddDialog();assert.equal(shown(),50,'another search starts from the first 50');assert.equal(more.textContent,'さらに50件表示（50 / 60件）');
c.els.deckCardFilter.value='card 1';c.els.deckOwnedType.value='';c.renderDeckOwnedAddDialog();assert.equal(shown(),31);assert.equal(more.hidden,true);
assert.match(code,/\$\("#moreDeckOwnedCards"\)\.addEventListener\("click", \(\) => \{ deckOwnedRenderLimit \+= 50; renderDeckOwnedAddDialog\(\); \}\);/);
