const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const c = { window: {} };
vm.createContext(c);
for (const file of ['mtg-jp-card-index.js', 'mtgjson-jp-search-index.js']) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), c);
c.MTG_JP_CARD_INDEX = c.window.MTG_JP_CARD_INDEX;
c.JP_CARD_SEARCH_INDEX = [...c.MTG_JP_CARD_INDEX, ...c.window.MTGJSON_JP_SEARCH_INDEX];
for (const name of ['JP_INDEX_BY_SCRYFALL_ID', 'JP_INDEX_BY_ORACLE_ID', 'JP_INDEX_BY_EN_NAME', 'JP_STANDALONE_NAMES', 'JP_ALIAS_TARGETS_EXACT']) c[name] = new Map();
for (const name of ['normalizeDisplayName', 'normalizeCardName', 'stripJapaneseReadings', 'normalizeAliasKey', 'isJapanese', 'pushUniqueTarget', 'buildJpSearchIndexes', 'indexJpItem', 'addJpAliasTargets', 'betterJapaneseIndexItem', 'preferredIndexedJapaneseName', 'jpIndexCardTitles', 'jpIndexNames', 'jpIndexNormalizedNames', 'jpIndexMatchesQuery', 'scryfallNameQuery', 'buildLocalIndexScryfallQuery', 'buildLocalIndexScryfallQueryChunks', 'scoreJapaneseDisplayName', 'sortJapaneseDisplayNames', 'localizeJapaneseFaceNames', 'displayJaNamesForIndexItem', 'splitDisplayNamesForFaces', 'joinedDisplayNameForFaces', 'cardSearchNames', 'jpIndexForCard', 'jpIndexMatchesCard', 'jpIndexImageMatchesCard', 'applyJpIndexToCard', 'cardLanguage', 'isJapaneseCard', 'isEnglishCard', 'shouldLocalizeDisplay', 'prefersJapaneseDisplay', 'nameOf']) {
  const start = code.indexOf(`function ${name}(`);
  assert(start >= 0, name);
  const lineEnd = code.indexOf('\n', start);
  const end = code.slice(start, lineEnd).trimEnd().endsWith('}') ? lineEnd : code.indexOf('\n}', start) + 2;
  vm.runInContext(code.slice(start, end), c);
}
c.buildJpSearchIndexes();
for (const [english, japanese] of [['Conflict', '対立の名誉教授 // 稲妻'], ['Abundance', '豊穣の名誉教授 // 新たな芽吹き'], ['Truce', '休戦の名誉教授 // 剣を鍬に'], ['Woe', '悲哀の名誉教授 // 悪魔の教示者']]) {
  const item = c.JP_CARD_SEARCH_INDEX.find(x => (x.enNames || []).includes(`Emeritus of ${english}`));
  const name = item.enNames.find(x => x.includes('//'));
  for (const language of [{ lang: 'ja' }, { lang: 'en', _preferJpDisplay: true }]) {
    const card = c.applyJpIndexToCard({ name, ...language, card_faces: name.split(' // ').map(name => ({ name })) });
    assert.equal(c.nameOf(card), japanese);
    assert.equal(card.card_faces[1].printed_name, japanese.split(' // ')[1]);
  }
  assert.equal(c.nameOf(c.applyJpIndexToCard({ name, lang: 'en' })), name);
  assert.equal(c.nameOf({ jpName: item.jaNames[0], lang: 'ja' }), japanese, 'previously cached mixed title');
}
// Two-part cards show both Japanese names, in the card's order, also when a saved copy holds only the first name.
for (const [name, japanese] of [['Marang River Regent // Coil and Catch', 'マラング川の執政 // 巻きつき捕らえ'], ['Horned Loch-Whale // Lagoon Breach', '有角の湖鯨 // 礁湖の決壊'], ['Kitsune Mystic // Autumn-Tail, Kitsune Sage', '狐の神秘家 // 狐の賢者、秋之尾'],
  ['Bilbo, Luckwearer // Burglar\'s Plot', '幸運児、ビルボ // 忍びの者の計画'], ['Ishgard, the Holy See // Faith & Grief', '山の都、イシュガルド // 信仰と欺瞞'], ['Campus Composer // Aqueous Aria', '構内の作曲家 // 水のアリア']]) {
  const oracle_id = c.MTG_JP_CARD_INDEX.find(x => x.scryfallName === name).oracleId;
  assert.equal(c.nameOf({ name, oracle_id, lang: 'ja', printed_name: japanese.split(' // ')[0] }), japanese);
  assert.equal(c.nameOf(c.applyJpIndexToCard({ name, oracle_id, lang: 'ja', card_faces: name.split(' // ').map(name => ({ name })) })), japanese);
  assert.equal(c.nameOf({ name, oracle_id, lang: 'en' }), name);
}
// A one-faced card with several Japanese names shows its main one, never the names joined like faces (真面目な身代わり, v460).
for (const row of JSON.parse(fs.readFileSync(path.join(root, 'scripts/main-japanese-names.json'), 'utf8'))) {
  const items = c.JP_CARD_SEARCH_INDEX.filter(x => x.oracleId === row.oracleId);
  assert(items.length && items.every(x => x.mainJaName === row.japanese), `${row.name}: run scripts/apply-main-japanese-names.mjs`);
}
const seenOneFaced = new Set();
const namesByOracle = new Map();
let checkedOneFaced = 0;
for (const item of c.JP_CARD_SEARCH_INDEX) namesByOracle.set(item.oracleId, new Set([...(namesByOracle.get(item.oracleId) || []), ...(item.jaNames || [])]));
for (const item of c.JP_CARD_SEARCH_INDEX) {
  const name = item.scryfallName || '';
  if (!name || [name, ...(item.enNames || [])].some(x => x.includes('//')) || item.images?.back || seenOneFaced.has(item.oracleId)) continue;
  seenOneFaced.add(item.oracleId);
  // Only a card with several names, or a name holding //, can end up joined; the rest are skipped to keep this quick.
  if (!(namesByOracle.get(item.oracleId).size > 1 || [...namesByOracle.get(item.oracleId)].some(x => x.includes('//')))) continue;
  checkedOneFaced += 1;
  const card = { name, oracle_id: item.oracleId, lang: 'ja', printed_name: '' };
  assert(!c.nameOf(c.applyJpIndexToCard(card)).includes('//'), name);
}
assert(seenOneFaced.size > 20000 && checkedOneFaced >= 70, `${checkedOneFaced} cards checked`);
const solemn = { name: 'Solemn Simulacrum', oracle_id: '00c0543c-2a1f-4425-8283-4062d74a1637', lang: 'ja' };
assert.equal(c.nameOf(c.applyJpIndexToCard(solemn)), '真面目な身代わり');
assert.equal(c.nameOf({ ...solemn, printed_name: '厳粛な身代わり // 真面目な身代わり' }), '真面目な身代わり', 'a copy saved with the joined name');
assert.equal(c.normalizeDisplayName('SP//dr, Piloted by Peni'), 'SP//dr, Piloted by Peni');
assert.equal(c.localizeJapaneseFaceNames('観念の名誉教授 // Ancestral Recall'), '観念の名誉教授 // 祖先の回想');
assert.equal(c.localizeJapaneseFaceNames('対立の名誉教授 // 未知の呪文'), '対立の名誉教授 // 未知の呪文');
assert.equal(c.localizeJapaneseFaceNames('English // Lightning Bolt'), 'English // Lightning Bolt');
assert.equal(c.localizeJapaneseFaceNames('稲妻'), '稲妻');
console.log('PASS: prepared spell names, both display language paths, face names, cached names, English preference and unknown-name fallback.');

// Import must not select a prepared spell's host card even when the API returns it first.
vm.runInContext(code.slice(code.indexOf('function escapeScryfallText('), code.indexOf('function pushImportedDeckEntry(')), c);
(async () => {
  const host = { name: 'Emeritus of Truce // Swords to Plowshares', lang: 'en', card_faces: [{ name: 'Emeritus of Truce' }, { name: 'Swords to Plowshares' }] };
  const swords = { name: 'Swords to Plowshares', lang: 'en' };
  let candidates = [host, swords];
  c.fetchScryfallSearch = async () => ({ ok: true, data: { data: candidates } });
  c.fetchSearchCandidates = async () => ({ cards: candidates });
  for (const input of ['Swords to Plowshares', '剣を鍬に', '剣を鍬に/Swords to Plowshares']) {
    assert.equal((await c.findCardForDeckImport(input)).name, swords.name, input);
  }
  assert.equal((await c.findCardForDeckImport('Emeritus of Truce')).name, host.name);
  assert.equal((await c.findCardForDeckImport(host.name)).name, host.name);
  candidates = [host];
  assert.equal(await c.findCardForDeckImport('Swords to Plowshares'), null);
  assert.equal(await c.findCardForDeckImport('剣を鍬に'), null);
  assert.equal(await c.findCardForDeckImport('Swords to Plowshare'), null);
  candidates = [{ name: 'Fire // Ice', card_faces: [{ name: 'Fire' }, { name: 'Ice' }] }];
  assert.equal((await c.findCardForDeckImport('Fire // Ice')).name, 'Fire // Ice');
  console.log('PASS: import Japanese/English/bilingual exact names, host-first results, host/full-face imports, and no incorrect fallback.');
})().catch(error => { console.error(error); process.exitCode = 1; });

assert.equal(c.jpIndexForCard({ name: 'Ancestral Recall' }), null);
assert.equal(c.nameOf(c.applyJpIndexToCard({ name: 'Ancestral Recall', _preferJpDisplay: true })), 'Ancestral Recall');
assert.equal(c.nameOf(c.applyJpIndexToCard({ name: 'Emeritus of Ideation // Ancestral Recall', _preferJpDisplay: true })), '観念の名誉教授 // 祖先の回想');
assert.equal(c.nameOf(c.applyJpIndexToCard({ name: 'Swords to Plowshares', _preferJpDisplay: true })), '剣を鍬に');
const ideation = c.JP_CARD_SEARCH_INDEX.find(item => (item.enNames || []).includes('Emeritus of Ideation'));
assert(!c.jpIndexCardTitles(ideation).includes('Ancestral Recall'));
assert(!c.JP_ALIAS_TARGETS_EXACT.get(c.normalizeAliasKey('観念の名誉教授 // Ancestral Recall')).includes('Ancestral Recall'));
console.log('PASS: standalone spells keep their own identity and host search targets exclude separate spell cards.');

assert(!c.buildLocalIndexScryfallQuery([ideation], '').includes('!"Ancestral Recall"'));
assert(!c.buildLocalIndexScryfallQueryChunks([ideation], '').join(' ').includes('!"Ancestral Recall"'));
console.log('PASS: both local search query paths exclude the separate prepared spell.');

c.JP_NORMALIZED_NAMES = new WeakMap();
for (const [spell, host] of [['祖先の回想', 'Emeritus of Ideation'], ['稲妻', 'Emeritus of Conflict'], ['剣を鍬に', 'Emeritus of Truce']]) {
  const item = c.JP_CARD_SEARCH_INDEX.find(item => (item.enNames || []).includes(host));
  assert(c.jpIndexMatchesQuery(item, spell, true));
  assert(c.jpIndexMatchesQuery(item, spell.slice(0, 2), false));
  assert(c.JP_ALIAS_TARGETS_EXACT.get(c.normalizeAliasKey(spell)).includes(host));
  assert(c.buildLocalIndexScryfallQuery([item], '').includes(host));
}
assert(!c.jpIndexMatchesQuery(ideation, '稲妻', false));
assert(!c.deckImportCardMatches({ name: 'Emeritus of Ideation // Ancestral Recall' }, ['祖先の回想']));
console.log('PASS: localized spell exact/partial searches resolve host cards without changing import identity.');

// Official gallery corrections must work for live API cards, old saved cards,
// Japanese partial searches and alternate printings without replacing images.
const corrections = c.window.MTG_JP_CARD_INDEX.filter(item => item.source === 'mtg-jp-card-gallery-name');
assert(corrections.length >= 89);
for (const item of corrections) {
  const name = item.scryfallName, expected = item.jaNames[0];
  const original = c.window.MTGJSON_JP_SEARCH_INDEX.find(row => row.oracleId === item.oracleId);
  const raw = { name, id: original?.scryfallId || item.scryfallId, oracle_id: item.oracleId, lang: 'ja', image_uris: {normal:'original-image'} };
  if (name.includes('//')) raw.card_faces = name.split(' // ').map(name => ({name}));
  const localized = c.applyJpIndexToCard(raw);
  assert.equal(c.nameOf(localized), expected, name);
  assert.equal(localized.image_uris.normal, 'original-image');
  assert.equal(c.nameOf({name, oracleId:item.oracleId, language:'ja', printedName:original?.jaNames[0] || name}), expected, 'saved '+name);
  assert(c.jpIndexMatchesQuery(item, expected.split(' // ')[0], true), name);
  assert(c.jpIndexMatchesQuery(item, expected.slice(0,3), false), name);
  assert(c.JP_ALIAS_TARGETS_EXACT.get(c.normalizeAliasKey(expected.split(' // ')[0])).includes(name), name);
  assert.equal(c.nameOf({...raw, lang:'en'}), name);
}
console.log('PASS: 89 official corrections, API and saved names, exact/partial aliases, English preference and image preservation.');
