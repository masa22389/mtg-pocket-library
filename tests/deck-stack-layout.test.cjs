// The deck editor's 「重ねる」 view draws the other copies behind the front card; 「通常」 draws one picture as before.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..');
const code=fs.readFileSync(path.join(root,'app.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const pick=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const c={state:{deckCardLayout:'stack'},localizedImageAttrs:()=>'',esc:x=>String(x)};
vm.createContext(c);vm.runInContext(pick('const DECK_STACK_MAX','function updateDeckLayoutSwitch('),c);
const backs=(shown,card={image:'a.jpg'})=>(c.deckStackBacks(card,shown).match(/<img /g)||[]).length;
assert.deepEqual([0,1,2,3,4,20].map(n=>backs(n)),[0,0,1,2,3,3]);
assert.equal(backs(4,null),0,'a deleted card has no picture to stack');
// The farthest card comes first, so nearer ones cover it.
assert(c.deckStackBacks({image:'a.jpg'},3).indexOf('deck-stack-back-2')<c.deckStackBacks({image:'a.jpg'},3).indexOf('deck-stack-back-1'));
c.state.deckCardLayout='tile';
assert.equal(backs(4),0);
assert.match(code,/\["stack", "list"\]\.includes\(appStorage\.getItem\(KEYS\.deckCardLayout\)\) \? appStorage\.getItem\(KEYS\.deckCardLayout\) : "tile"/,'the usual view is the default');
assert.equal((html.match(/data-deck-layout="(tile|stack)"/g)||[]).length,2);
console.log('PASS: the deck screen can stack copies of a card and switch back.');
