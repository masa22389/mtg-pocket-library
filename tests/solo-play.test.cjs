// 一人回し: the game functions (shuffle, opening hand, London mulligan, moves, next turn) and the screen's wiring.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const pick = (from, to) => code.slice(code.indexOf(from), code.indexOf(to, code.indexOf(from)));
const c = {};
vm.createContext(c);
vm.runInContext(pick('const SOLO_HAND_SIZE', "// The deck screen's cards") + '\nthis.api={soloShuffle,soloNewGame,soloDraw,soloZoneOf,soloMove,soloMulligan,soloKeep,soloToggleBottomPick,soloConfirmBottom,soloNextTurn,soloIsLand};', c);
const s = c.api;
// A fixed random source keeps the shuffles repeatable.
const seeded = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cards = [
  ...Array.from({ length: 24 }, (_, i) => ({ id: `l${i}`, section: 'main', card: { name: 'Island' }, land: true })),
  ...Array.from({ length: 36 }, (_, i) => ({ id: `s${i}`, section: 'main', card: { name: 'Brainstorm' }, land: false })),
  { id: 'cmd', section: 'commander', card: { name: 'Atraxa' }, land: false },
];
const all = game => Object.values(game.zones).flat();

const shuffled = s.soloShuffle(cards.map(card => card.id), seeded());
assert.equal(shuffled.length, 61);
assert.deepEqual([...shuffled].sort(), cards.map(card => card.id).sort(), 'a shuffle keeps every card once');

const game = s.soloNewGame(cards, { life: 40, random: seeded() });
assert.equal(game.zones.hand.length, 7, 'the opening hand is 7 cards');
assert.equal(game.zones.library.length, 53);
assert.deepEqual([...game.zones.command], ['cmd'], 'the commander starts in the command zone');
assert.equal(game.life, 40);
assert.equal(game.phase, 'mulligan');
assert.equal(new Set(all(game)).size, 61);

// Two mulligans, then keeping: two cards go to the bottom.
s.soloMulligan(game, seeded(3));
s.soloMulligan(game, seeded(5));
assert.equal(game.mulligans, 2);
assert.equal(game.zones.hand.length, 7, 'a London mulligan draws 7 again');
assert.equal(new Set(all(game)).size, 61, 'a mulligan loses no card');
s.soloKeep(game);
assert.equal(game.phase, 'bottom');
const [first, second, third] = game.zones.hand;
s.soloToggleBottomPick(game, first);
assert.equal(s.soloConfirmBottom(game), false, 'two cards must be picked');
s.soloToggleBottomPick(game, second);
s.soloToggleBottomPick(game, third);
assert.deepEqual([...game.bottomPicks], [first, second], 'no more than the mulligan count can be picked');
assert.equal(s.soloConfirmBottom(game), true);
assert.equal(game.phase, 'play');
assert.equal(game.zones.hand.length, 5);
assert.deepEqual([...game.zones.library.slice(-2)], [first, second], 'the picked cards are at the bottom, in the order picked');

// Moving, tapping and counters.
const land = game.zones.hand[0];
s.soloMove(game, land, 'battlefield');
assert.equal(s.soloZoneOf(game, land), 'battlefield');
game.tapped[land] = true; game.counters[land] = 2;
s.soloNextTurn(game);
assert.equal(game.turn, 2);
assert.equal(game.tapped[land], undefined, 'the next turn untaps everything');
assert.equal(game.zones.hand.length, 5, 'and draws one card');
game.counters[land] = 2; game.tapped[land] = true;
s.soloMove(game, land, 'graveyard');
assert.equal(game.counters[land], undefined, 'leaving the battlefield clears counters');
assert.equal(game.tapped[land], undefined, 'and the tapped state');
const top = game.zones.hand[0];
s.soloMove(game, top, 'library', 'top');
assert.equal(game.zones.library[0], top, 'a card put on top is the next draw');
s.soloDraw(game, 1);
assert.equal(game.zones.hand.at(-1), top);
assert.equal(new Set(all(game)).size, 61, 'no card is lost or doubled');
assert.equal(s.soloDraw({ zones: { library: [], hand: [] } }, 1), 0, 'drawing from an empty library draws nothing');

// Land detection follows the front face's type.
assert.equal(s.soloIsLand({ typeLine: 'Basic Land — Island' }), true);
assert.equal(s.soloIsLand({ typeLine: 'Sorcery // Land' }), false, 'a modal card counts by its front face');
assert.equal(s.soloIsLand({ typeLine: 'Artifact Creature — Golem' }), false);

// The deck screen opens it, and the game is never saved.
assert.match(html, /<button id="openSoloPlay" type="button" class="ghost solo-play-open">一人回しで試す<\/button>/);
assert.match(html, /<dialog id="soloPlayDialog"/);
const soloCode = pick('const SOLO_HAND_SIZE', '$("#moreDeckSearchResults")');
assert.ok(!/persist\(|appStorage\.setItem|state\.decks|state\.collection\s*=/.test(soloCode), 'solo play never saves or changes decks or the collection');
console.log('PASS: solo play shuffles, deals 7, takes London mulligans, moves cards and never saves.');
