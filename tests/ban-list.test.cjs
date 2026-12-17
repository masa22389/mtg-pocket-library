const test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const code=read('app.js'),html=read('index.html');
const c={window:{}};vm.createContext(c);
vm.runInContext(read('mtg-ban-list.js'),c);
vm.runInContext(code.slice(code.indexOf('const BAN_LIST = window'),code.indexOf('// One saved list per format for a day')),c);
const plain=value=>JSON.parse(JSON.stringify(value));

test('banned, unusable, legal and unknown cards',()=>{
  const lotus={standard:'not_legal',modern:'not_legal',legacy:'banned',premodern:'not_legal'};
  assert.equal(c.cardFormatStatus('Black Lotus',lotus,'legacy'),'banned');
  assert.equal(c.cardFormatStatus('Black Lotus',lotus,'modern'),'not_legal');
  assert.equal(c.cardFormatStatus('Force of Will',{modern:'not_legal',legacy:'legal'},'legacy'),'legal');
  assert.equal(c.cardFormatStatus('X',null,'legacy'),'','no data is never marked');
  assert.equal(c.cardFormatStatus('X',{},'middleschool'),'');
  assert.equal(c.cardFormatStatus('Black Lotus',lotus,undefined),'','カジュアル has no rules');
});
test('Middle School has its own ban list and more sets than Premodern',()=>{
  assert.equal(c.cardFormatStatus('Dark Ritual',{premodern:'legal'},'middleschool'),'banned');
  assert.equal(c.cardFormatStatus('Force of Will',{premodern:'banned'},'middleschool'),'legal');
  assert.equal(c.cardFormatStatus('Imperial Edict',{premodern:'not_legal'},'middleschool'),'legal');
  assert.equal(c.cardFormatStatus('Black Lotus',{premodern:'not_legal'},'middleschool'),'not_legal');
});
test('ban months: newest first, unknown next, special groups last',()=>{
  assert.equal(c.banSinceText('modern','Fury'),'2023年12月');
  assert.equal(c.banSinceText('modern',"Phlage, Titan of Fire's Fury"),'2026年5月');
  assert.equal(c.banSinceText('modern','Golgari Grave-Troll'),'2017年1月','banned again after an unban');
  assert.equal(c.banSinceText('modern','No Such Card'),'');
  const groups=plain(c.banListGroups(['Black Lotus','Grief','Psychic Frog','Crusade','No Such Card'].map(name=>({name})),'legacy'));
  assert.deepEqual(groups.map(g=>g.label),['2024年12月〜','2024年8月〜','1996年5月〜','禁止時期を未登録','文化的に不適切とされたカード（2020年6月〜）']);
});
test('every format of the deck editor is either covered or カジュアル',()=>{
  const options=[...html.match(/<select id="deckFormat">(.*?)<\/select>/)[1].matchAll(/<option>(.*?)<\/option>/g)].map(m=>m[1]);
  const keys=Object.keys(vm.runInContext('FORMAT_LEGALITY_KEYS',c));
  assert.deepEqual(options.filter(o=>!keys.includes(o)),['カジュアル']);assert.deepEqual(keys.filter(k=>!options.includes(k)),[]);
});
test('the timeline reader',async()=>{
  const {parseTimeline,banMonth}=await import('../scripts/update-ban-list.mjs');
  const lines=parseTimeline(`<h2 id="1994">1994</h2><h2>2023</h2><h3>December</h3><ul><li>Modern: Fury and Up the Beanstalk are banned.</li></ul><h2>2026</h2><h3>May</h3><ul><li>Modern: Phlage, Titan of Fire&#39;s Fury is banned. Violent Outburst is unbanned.</li></ul><h2>References</h2>`);
  assert.equal(banMonth(lines,'Modern','Fury',["Phlage, Titan of Fire's Fury",'Fury']),'2023-12');
  assert.equal(banMonth(lines,'Modern','Violent Outburst'),'');
  assert.equal(banMonth(lines,'Legacy','Fury'),'');
});
