// 使用中カード's 詳細検索: color identity, mana value and card type, with the same choices as card search.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const c = {};
vm.createContext(c);
vm.runInContext(code.slice(code.indexOf('function inUseCardMatchesFilters('), code.indexOf('function inUseFilterValues(')), c);
const match = c.inUseCardMatchesFilters;
const bolt = { colorIdentity: ['R'], manaValue: 1, typeLine: 'Instant' };
const fable = { colorIdentity: ['R'], manaValue: 3, typeLine: 'Enchantment — Saga' };
const ring = { colorIdentity: [], manaValue: 1, typeLine: 'Artifact' };
const charm = { color_identity: ['U', 'R'], cmc: 2, type_line: 'Instant' };
const titan = { colorIdentity: ['G'], manaValue: 8, typeLine: 'Creature — Giant' };
const pass = (filters, cards) => cards.filter(card => match(card, filters)).length;
const all = [bolt, fable, ring, charm, titan];
assert.equal(pass({}, all), 5, 'no condition keeps every card');
assert.equal(pass({ color: 'R' }, all), 3, 'red includes the multicolor card with red');
assert.equal(pass({ color: 'C' }, all), 1, '無色 is an empty color identity');
assert.equal(pass({ color: 'M' }, all), 1, '多色 is two colors or more');
assert.equal(pass({ mana: '1' }, all), 2);
assert.equal(pass({ mana: '7+' }, all), 1);
assert.equal(pass({ mana: '0' }, [{ typeLine: 'Land' }]), 1, 'a card without a mana value counts as 0');
assert.equal(pass({ type: 'Instant' }, all), 2, 'Scryfall-style fields work too');
assert.equal(pass({ color: 'R', type: 'Instant', mana: '1' }, all), 1, 'conditions combine');
// The panel, its three choices and the clear button exist; tapping 詳細検索 opens it.
for (const id of ['openInUseAdvanced', 'inUseAdvancedPanel', 'inUseColor', 'inUseMana', 'inUseType', 'clearInUseFilters', 'inUseFilterSummary']) assert.match(html, new RegExp(`id="${id}"`));
assert.match(html, /<select id="inUseType"><option value="">すべて<\/option><option value="Creature">クリーチャー<\/option>/);
assert.match(code, /groups\.filter\(group => \(!query \|\| collectionCardMatchesText\(group\.card, query\)\) && inUseCardMatchesFilters\(group\.card, filters\)\)/);
console.log('PASS: 使用中カード filters by color identity, mana value and card type.');
