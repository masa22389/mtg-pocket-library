// ブラケット目安: the official conditions of 2026-12-14, applied to the cards of a deck.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const root = path.join(__dirname, '..'), code = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const c = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.join(root, 'mtg-bracket.js'), 'utf8'), c);
vm.runInContext(code.slice(code.indexOf('const GAME_CHANGER_DATE'), code.indexOf('const GAME_CHANGER_CACHE_KEY')) + code.slice(code.indexOf('const BRACKET_DATA'), code.indexOf('function paintDeckBracket(')), c);
const data = c.window.MTG_BRACKET;
const estimate = (names, commanders = []) => c.bracketEstimate([...names, ...commanders].map(name => ({ oracleId: '', name, label: name, commander: commanders.includes(name), category: c.gameChangerCategory({ name }, null) })));
const label = (...args) => estimate(...args).label;

test('Game Changers and fast mana', () => {
  assert.equal(label(['Sol Ring', 'Island']), '1〜2');
  assert.equal(label(['Rhystic Study', 'Farewell', 'Smothering Tithe']), '3以上');
  assert.equal(label(['Rhystic Study', 'Farewell', 'Smothering Tithe', 'Demonic Tutor']), '4以上');
  assert.equal(label(['Mana Vault']), '4以上', 'no fast mana in bracket 3');
  assert.equal(label(['Mana Vault', 'Mox Opal', 'Chrome Mox']), '4以上');
  assert.equal(label(['Mana Vault', 'Mox Opal', 'Chrome Mox', 'Ancient Tomb']), '5', 'up to three fast mana in bracket 4');
  const six = ['Rhystic Study', 'Farewell', 'Smothering Tithe', 'Demonic Tutor', 'Gamble', 'Entomb'];
  assert.equal(label(six), '4以上');
  assert.equal(label([...six, 'Intuition']), '5', 'up to six in bracket 4');
});
test('two-card combos', () => {
  const found = estimate(["Thassa's Oracle", 'Demonic Consultation']);
  assert.equal(found.label, '4以上');
  assert.ok(found.reasons.some(row => row.title === '2枚コンボ' && row.combo));
  assert.equal(label(["Thassa's Oracle"]), '3以上', 'one half is only a Game Changer');
  const conditional = estimate(['Exquisite Blood', 'Sanguine Bond']);
  assert.deepEqual([conditional.label, conditional.possible], ['1〜2', 4], 'a combo that needs a trigger is pointed out in the heading');
  const row = data.combos.find(combo => combo[5] === 1 && combo[2]), [a, b] = row.map(index => data.cards[index]?.[1]);
  assert.ok(!estimate([a, b]).reasons.some(item => item.combo === row[4]), 'needs its commander');
  assert.ok(estimate([b], [a]).reasons.some(item => item.combo === row[4]));
});
test('mass land denial and extra turns', () => {
  assert.equal(label(['Armageddon']), '5');
  assert.equal(label(['Blood Moon']), '5');
  const walker = estimate(['Liliana of the Veil']);
  assert.deepEqual([walker.label, walker.checks.length, walker.possible], ['1〜2', 1, 0]);
  const one = estimate(['Time Warp']);
  assert.deepEqual([one.label, one.checks.length], ['1〜2', 1], 'a single Time Warp is fine');
  assert.equal(label(['Time Warp', 'Temporal Manipulation']), '4以上');
});
test('cards are matched by oracle ID before their name', () => {
  const [oracleId, name] = [data.landDenial.find(row => row.name === 'Armageddon').oracleId, 'ハルマゲドン'];
  assert.equal(c.bracketEstimate([{ oracleId, name, label: name, category: '' }]).label, '5');
  assert.equal(c.bracketEstimate([{ oracleId: 'other', name: 'Armageddon', label: name, category: '' }]).label, '1〜2');
});
test('the data file is complete', () => {
  assert.ok(data.combos.length > 2000 && data.landDenial.length > 80 && data.extraTurns.length > 40);
  for (const [a, b, , effects, id] of data.combos) assert.ok(data.cards[a] && data.cards[b] && /^[WYTMDBKRLGX]{0,3}$/.test(effects) && /^\d+-\d+/.test(id));
  for (const row of [...data.landDenial, ...data.extraTurns]) assert.ok(row.oracleId && row.id && row.image);
});
