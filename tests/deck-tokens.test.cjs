const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const c={};vm.createContext(c);
vm.runInContext(code.slice(code.indexOf('function tokenPartsOf('),code.indexOf('const deckTokenPartsCache')),c);
// Tokens, emblems, dungeons and markers count; ordinary related cards and the card itself don't.
const names=card=>Array.from(c.tokenPartsOf(card)).map(p=>p.name);
assert.deepEqual(names({name:'Ragavan',all_parts:[{name:'Ragavan',component:'combo_piece',type_line:'Legendary Creature'},{name:'Treasure',component:'token',type_line:'Token Artifact — Treasure'},{name:'Kari Zev',component:'combo_piece',type_line:'Legendary Creature — Human Pirate'}]}),['Treasure']);
assert.deepEqual(names({name:'Elspeth',all_parts:[{name:'Elspeth Emblem',component:'combo_piece',type_line:'Emblem — Elspeth'},{name:'The Monarch',component:'combo_piece',type_line:'Card'},{name:'Lost Mine',component:'combo_piece',type_line:'Dungeon'}]}),['Elspeth Emblem','The Monarch','Lost Mine']);
assert.deepEqual(names({name:'Plain'}),[]);
// Lookup prefers the oracle id, so printings share one request; local ids aren't sent as Scryfall ids.
assert.equal(c.deckTokenLookup({oracleId:'o1',scryfallId:'x'}).key,'oracle:o1');
assert.equal(c.deckTokenLookup({oracle_id:'o2'}).key,'oracle:o2');
assert.equal(c.deckTokenLookup({scryfallId:'37108cd4-aaaa-4bbb-8ccc-000000000000',name:'A'}).key,'id:37108cd4-aaaa-4bbb-8ccc-000000000000');
assert.equal(c.deckTokenLookup({scryfallId:'sample-1',name:'A'}).key,'name:A');
assert.equal(c.deckTokenLookup({}),null);
// Different printings of a token merge by oracle id, tokens of the same name stay apart, and a missing detail still lists.
const details=new Map([['t1',{oracle_id:'tr',name:'Treasure',type_line:'Token Artifact',image_uris:{normal:'t.jpg'}}],['t2',{oracle_id:'tr',name:'Treasure',type_line:'Token Artifact'}],['s1',{oracle_id:'s1o',name:'Soldier',power:'1',toughness:'1',card_faces:[{image_uris:{normal:'s.jpg'}}]}],['s2',{oracle_id:'s2o',name:'Soldier',power:'2',toughness:'2'}]]);
const list=Array.from(c.buildDeckTokenList([{name:'A',parts:[{id:'t1',name:'Treasure'},{id:'s1',name:'Soldier'}]},{name:'B',parts:[{id:'t2',name:'Treasure'},{id:'s2',name:'Soldier'},{id:'none',name:'Monarch',type_line:'Card'}]},{name:'C',parts:[]}],details));
assert.equal(list.length,4);assert.equal(list[0].name,'Treasure');assert.deepEqual(Array.from(list[0].sources),['A','B']);assert.equal(list[0].image,'t.jpg');
assert.deepEqual(list.filter(t=>t.name==='Soldier').map(t=>t.power).sort(),['1','2']);
assert.equal(list.find(t=>t.power==='1').image,'s.jpg');
assert.equal(list.find(t=>t.name==='Monarch').image,'');
// Japanese images: other languages and imageless cards are skipped, and a sharper scan replaces a low-resolution one.
const ja=c.japaneseTokenImages([{lang:'ja',oracle_id:'a',image_status:'lowres',image_uris:{normal:'low.jpg'}},{lang:'ja',oracle_id:'a',image_status:'highres_scan',image_uris:{normal:'high.jpg'}},{lang:'ja',oracle_id:'a',image_status:'lowres',image_uris:{normal:'later.jpg'}},{lang:'en',oracle_id:'b',image_uris:{normal:'en.jpg'}},{lang:'ja',oracle_id:'c'},{lang:'ja',oracle_id:'d',card_faces:[{image_uris:{normal:'face.jpg'}}]}]);
assert.equal(ja.get('a').image,'high.jpg');assert.equal(ja.has('b'),false);assert.equal(ja.has('c'),false);assert.equal(ja.get('d').image,'face.jpg');
assert.equal(list[0].oracleId,'tr');
// Names: subtypes compose, markers and emblems have their own names, and a proper name or unknown word stays English.
assert.equal(c.tokenJapaneseName('Treasure','Token Artifact — Treasure'),'宝物');
assert.equal(c.tokenJapaneseName('Human Knight','Token Creature — Human Knight'),'人間・騎士');
assert.equal(c.tokenJapaneseName('Orc Army','Token Creature — Orc Army'),'オーク・軍団');
assert.equal(c.tokenJapaneseName('The Monarch','Card'),'統治者');
assert.equal(c.tokenJapaneseName('Elspeth, Knight-Errant Emblem','Emblem — Elspeth'),'紋章');
assert.equal(c.tokenJapaneseName('Marit Lage','Legendary Token Creature — Avatar'),'');
assert.equal(c.tokenJapaneseName('On an Adventure','Card'),'');
// Types: every word must be known, or the English line is kept.
assert.equal(c.tokenJapaneseType('Token Creature — Human Knight'),'トークン・クリーチャー — 人間・騎士');
assert.equal(c.tokenJapaneseType('Token Artifact — Clue'),'トークン・アーティファクト — 手掛かり');
assert.equal(c.tokenJapaneseType('Legendary Token Creature — Avatar'),'伝説のトークン・クリーチャー — アバター');
assert.equal(c.tokenJapaneseType('Token Creature — Nonsense'),'');
assert.equal(c.tokenJapaneseType('Card'),'');
// Copy tokens: a permanent with storm, myriad or "a token that's a copy" adds the blank Copy token; spell copies don't.
assert.deepEqual(names({name:'Stormscale Scion',type_line:'Creature — Dragon',oracle_text:'Flying\nStorm (When you cast this spell, copy it for each spell cast before it this turn. Copies become tokens.)'}),['Copy']);
assert.equal(c.makesCopyToken({oracle_text:"Myriad (Whenever this creature attacks, for each opponent other than defending player, you may create a token that's a copy of this creature that's tapped and attacking that player or a planeswalker they control. Exile the tokens at end of combat.)"}),true);
assert.equal(c.makesCopyToken({card_faces:[{oracle_text:'Create two tokens that are copies of target creature.'}]}),true);
assert.equal(c.makesCopyToken({oracle_text:'Storm (When you cast this spell, copy it for each spell cast before it this turn. You may choose new targets for the copies.)\nGrapeshot deals 1 damage to any target.'}),false);
assert.equal(c.makesCopyToken({oracle_text:'Copy target instant or sorcery spell.'}),false);
// A dungeon's own tokens count; its links to other dungeons and venture cards don't, and other cards give none.
assert.deepEqual(Array.from(c.dungeonTokenParts({type_line:'Dungeon',all_parts:[{name:'Goblin',component:'token'},{name:'Treasure',component:'token'},{name:'Tomb of Annihilation',component:'combo_piece',type_line:'Dungeon'},{name:'Shortcut Seeker',component:'combo_piece'}]})).map(p=>p.name),['Goblin','Treasure']);
assert.equal(c.dungeonTokenParts({type_line:'Dungeon — Undercity // Card',all_parts:[{name:'Skeleton',component:'token'}]}).length,1);
assert.equal(c.dungeonTokenParts({type_line:'Token Artifact — Treasure',all_parts:[{name:'Treasure',component:'token'}]}).length,0);
assert.equal(c.dungeonTokenParts(undefined).length,0);
// Dungeons and Copy have Japanese names.
assert.equal(c.tokenJapaneseName('Lost Mine of Phandelver','Dungeon'),'ファンデルヴァーの失われた鉱山');
assert.equal(c.tokenJapaneseName('Tomb of Annihilation','Dungeon'),'魂を喰らう墓');
assert.equal(c.tokenJapaneseName('Undercity // The Initiative','Dungeon — Undercity // Card'),'地下街／イニシアチブ');
assert.equal(c.tokenJapaneseName('Copy','Token'),'コピー');
assert.equal(c.tokenJapaneseType('Dungeon'),'ダンジョン');
assert.equal(c.tokenJapaneseType('Dungeon — Undercity // Card'),'ダンジョン — 地下街');
assert.equal(c.tokenJapaneseType('Token'),'トークン');
assert.equal(c.tokenJapaneseType('Token Legendary Creature — God Horror'),'伝説のトークン・クリーチャー — 神・ホラー');
console.log('PASS: token parts, lookups and the merged list.');
