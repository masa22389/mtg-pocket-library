// 所持カードから1枚削除 in the deck editor: takes one owned copy, never a card out of a deck.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const c = vm.createContext({ structuredClone, deckCardSnapshot: card => ({ scryfallId: card.scryfallId, name: card.name }) });
vm.runInContext(code.slice(code.indexOf('function deckEntryOwnedLots('), code.indexOf('function ownedLotLabel(')), c);
const lots = () => [{ id: 'a', scryfallId: 's1', name: 'Opt', quantity: 2 }, { id: 'b', scryfallId: 's1', name: 'Opt', finish: 'foil', quantity: 1, favorite: true }, { id: 'c', scryfallId: 's2', name: 'Opt', quantity: 3 }];
const ids = list => Array.from(list, item => item.id + item.quantity).join();

test('only lots of the printing shown can be reduced', () => {
  assert.equal(ids(c.deckEntryOwnedLots({ cardId: 'a' }, lots())), 'a2,b1');
  assert.equal(ids(c.deckEntryOwnedLots({ cardId: 'scryfall-s2', card: { scryfallId: 's2' } }, lots())), 'c3');
  assert.equal(ids(c.deckEntryOwnedLots({ cardId: 'x', card: { scryfallId: 's9' } }, lots())), '');
  assert.equal(ids(c.deckEntryOwnedLots(null, lots())), '');
});
test('one copy goes, and 元に戻す restores the lot with its details and place', () => {
  const list = lots();
  assert.equal(c.takeOneOwnedCopy(list, 'a').left, 1); assert.equal(ids(list), 'a1,b1,c3');
  const taken = c.takeOneOwnedCopy(list, 'b');
  assert.equal(taken.left, 0); assert.equal(ids(list), 'a1,c3');
  c.putBackOwnedCopy(list, taken);
  assert.equal(ids(list), 'a1,b1,c3'); assert.equal(list[1].favorite, true); assert.equal(list[1].finish, 'foil');
  assert.equal(c.takeOneOwnedCopy(list, 'zzz'), null);
});
test('decks keep the card after its last owned copy goes', () => {
  const lot = lots()[1], entry = () => ({ cardId: 'b', section: 'main', quantity: 4 });
  const deck = { entries: [entry(), { cardId: 'c', quantity: 1 }], versions: [{ entries: [entry()], draft: { entries: [{ ...entry(), card: { scryfallId: 'old', name: 'Old print' } }] } }], mergeUndo: { source: { entries: [entry()] } } };
  c.keepDeckEntriesOfRemovedLot([deck, null], lot);
  for (const kept of [deck.entries[0], deck.versions[0].entries[0], deck.versions[0].draft.entries[0], deck.mergeUndo.source.entries[0]]) {
    assert.equal(kept.card.scryfallId, 's1'); assert.equal(kept.quantity, 4);
  }
  assert.equal(deck.entries.length, 2); assert.equal(deck.entries[1].card, undefined);
});
