// ゲームチェンジャーリスト: the official categories, and cards added after them.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const c = vm.createContext({});
vm.runInContext(code.slice(code.indexOf('const GAME_CHANGER_DATE'), code.indexOf('const GAME_CHANGER_CACHE_KEY')) + ';this.categories = GAME_CHANGER_CATEGORIES;', c);

test('game changer categories match the official counts', () => {
  assert.equal(c.categories.map(([label, names]) => label + names.length).join(), '妨害17,チューター15,リソース・アドバンテージ11,パーマネント・ファストマナ12,コンボパーツ4');
  const names = c.categories.flatMap(([, list]) => [...list]);
  assert.equal(new Set(names).size, 59);
});
test('game changer groups follow Scryfall', () => {
  const rows = ['Mox Opal', "Tergrid, God of Fright // Tergrid's Lantern", 'Brand New Card'].map(name => ({ name }));
  assert.equal(c.gameChangerGroups(rows).map(group => group.label + ':' + group.rows.map(row => row.name).join('/')).join(), "妨害:Tergrid, God of Fright // Tergrid's Lantern,パーマネント・ファストマナ:Mox Opal,カテゴリー未登録:Brand New Card");
  assert.equal(c.gameChangerGroups([]).length, 0);
});
test('a deck card is marked by Scryfall\'s list, or by the table until that is loaded', () => {
  const rows = [{ oracleId: 'o1', name: 'Mox Opal' }, { oracleId: 'o2', name: "Tergrid, God of Fright // Tergrid's Lantern" }, { oracleId: 'o3', name: 'Brand New Card' }];
  assert.equal(c.gameChangerCategory({ oracleId: 'o1', name: 'オパールのモックス' }, rows), 'パーマネント・ファストマナ');
  assert.equal(c.gameChangerCategory({ name: 'Tergrid, God of Fright' }, rows), '妨害');
  assert.equal(c.gameChangerCategory({ name: 'Brand New Card' }, rows), 'カテゴリー未登録');
  assert.equal(c.gameChangerCategory({ name: 'Mana Vault' }, rows), '', 'taken off the list');
  assert.equal(c.gameChangerCategory({ name: 'Mana Vault' }, null), 'パーマネント・ファストマナ');
  assert.equal(c.gameChangerCategory({ name: 'Sol Ring' }, null), '');
  assert.equal(c.gameChangerCategory(null, rows), '');
});
