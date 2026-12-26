// The 別イラスト・収録版 lists can be narrowed by expansion name or code.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const c = vm.createContext({ JP_CARD_SEARCH_INDEX: [] });
const slice = (from, to) => vm.runInContext(code.slice(code.indexOf(from), code.indexOf(to)), c);
slice('const SET_JA_NAMES = {', 'const COMPLETE_SET_OVERRIDES');
slice('function normalizeSetCode(', 'function getAllKnownSets(');
slice('const SET_JA_NAME_CACHE', 'function resolveSetInput(');
slice('function normalizeSetPickerText(', 'function setPickerLabel(');
slice('function foldSetQueryText(', 'function renderSetPickerList(');
const prints = [['isd', 'Innistrad'], ['mid', 'Innistrad: Midnight Hunt'], ['vow', 'Innistrad: Crimson Vow'], ['rav', 'Ravnica: City of Guilds'], ['grn', 'Guilds of Ravnica'], ['one', 'Phyrexia: All Will Be One'], ['ulg', "Urza's Legacy"], ['xyz', 'Stone Set'], ['ice', 'Ice Age']]
  .map(([set, set_name]) => ({ set, set_name }));
const find = query => c.filterPrintsBySetQuery(prints, query).map(card => card.set).join();

test('expansion search by Japanese name, code and English name', () => {
  assert.equal(find('イニストラード'), 'isd,mid,vow');
  assert.equal(find('ラヴニカ'), 'rav,grn');
  assert.equal(find('ラブニカ'), 'rav,grn', 'ヴ and ブ are the same');
  assert.equal(find('いにすと'), 'isd,mid,vow', 'hiragana before conversion');
  assert.equal(find('ISD'), 'isd');
  assert.equal(find('ｍｉｄ'), 'mid', 'full-width letters');
  assert.equal(find('one'), 'one', 'a code does not match English names');
  assert.equal(find('ravnica'), 'rav,grn');
  assert.equal(find('該当なし'), '');
  const extra = [{ set: 'clu', set_name: 'Ravnica: Clue Edition' }, { set: 'prwk', set_name: 'GRN Ravnica Weekend' }, { set: 'ddp', set_name: 'Duel Decks: Zendikar vs. Eldrazi' }, { set: 'por', set_name: 'Portal' }];
  const more = query => c.filterPrintsBySetQuery(extra, query).map(card => card.set).join();
  assert.equal(more('ラヴニカ'), 'clu,prwk', 'sets without a Japanese name');
  assert.equal(more('デュエルデッキ'), 'ddp');
  assert.equal(more('ポータル'), 'por');
  assert.equal(find('  '), prints.map(card => card.set).join());
});
