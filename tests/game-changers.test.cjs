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
