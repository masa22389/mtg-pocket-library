// 今後の予定: releases from the saved set list, the official list, own events, and what a rotation takes.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const pick = (from, to) => code.slice(code.indexOf(from), code.indexOf(to, code.indexOf(from)));
const c = { window: {}, DAY_MS: 86400000, state: {}, getSetJapaneseName: code => ({ nau: 'ノークティス：深淵の水府' })[code] || '',
  normalizeCardName: value => String(value || '').toLowerCase(), nameOf: card => card.printedName || card.name,
  deckLatestEntries: deck => deck.entries, cardForDeckEntry: entry => entry.card };
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root, 'mtg-schedule.js'), 'utf8'), c);
vm.runInContext(pick('// ===== 今後の予定 =====', 'async function loadRotationCards(') +
  '\nObject.assign(this,{releaseScheduleItems,scheduleItems,rotationQuery,rotationImpact,formatScheduleDate,scheduleCountdown,isDateKey});', c);

// The official list is well formed.
const schedule = c.window.MTG_SCHEDULE;
assert.ok(c.isDateKey(schedule.checkedAt));
for (const item of schedule.events) {
  assert.ok(['event', 'rotation'].includes(item.type), item.id);
  assert.ok(c.isDateKey(item.date) && (!item.endDate || (c.isDateKey(item.endDate) && item.endDate >= item.date)), item.id);
  assert.match(item.url, /^https:\/\//, item.id);
  for (const link of item.links || []) { assert.match(link.url, /^https:\/\//, item.id); assert.ok(link.label, item.id); }
  assert.ok(item.domestic === undefined || (item.domestic === true && item.type === 'event' && /日本/.test(item.place)), item.id);
}
assert.ok(schedule.events.some(item => item.id === 'pc-aichi-2027' && item.domestic && item.date === '2027-02-06'), 'PC Aichi 2027 is listed as a domestic event');
assert.match(code, /scheduleFilter === "domestic" \? item\.type === "event" && item\.domestic === true/);
assert.equal(new Set(schedule.events.map(item => item.id)).size, schedule.events.length, 'ids are unique');

const sets = [
  { code: 'nau', name: 'Nauctis: The Sunken Realm', released_at: '2027-02-05', set_type: 'expansion' },
  { code: 'nac', name: 'Nauctis: The Sunken Realm Commander', released_at: '2027-02-05', set_type: 'commander' },
  { code: 'tok', name: 'Tokens', released_at: '2027-02-05', set_type: 'token' },
  { code: 'old', name: 'Old Set', released_at: '2026-09-01', set_type: 'expansion' },
  { code: 'woe', name: 'Wilds of Eldraine', released_at: '2023-09-08', set_type: 'expansion' },
  { code: 'dsk', name: 'Duskmourn', released_at: '2024-09-27', set_type: 'expansion' },
  { code: 'fdn', name: 'Foundations', released_at: '2024-11-15', set_type: 'core' },
  { code: 'dmu', name: 'Dominaria United', released_at: '2022-09-09', set_type: 'expansion' },
  { code: 'mh3', name: 'Modern Horizons 3', released_at: '2024-06-14', set_type: 'draft_innovation' },
];
const releases = c.releaseScheduleItems(sets, '2026-12-02', schedule.releaseNotes);
assert.equal(releases.length, 1, 'a set and its commander decks are one entry; tokens and old sets are left out');
assert.equal(releases[0].title, 'ノークティス：深淵の水府');
assert.match(releases[0].detail, /同時発売：Nauctis: The Sunken Realm Commander/);
assert.match(releases[0].detail, /プレリリース/);

c.state.sets = sets;
c.state.myEvents = [{ id: 'm1', date: '2026-12-20', title: '店舗大会' }, { id: 'm2', date: '2026-10-01', title: '昔の予定' }, { id: 'bad', date: 'x', title: '壊れた予定' }];
const items = c.scheduleItems('2026-12-02');
assert.deepEqual([...items.map(item => item.date)], [...items.map(item => item.date)].sort(), 'sorted by date');
assert.ok(items.some(item => item.id === 'm1' && item.type === 'mine'));
assert.ok(!items.some(item => item.id === 'm2' || item.id === 'bad'), 'over 30 days past, or no valid date, is not shown');
assert.ok(items.some(item => item.type === 'rotation') && items.some(item => item.type === 'event') && items.some(item => item.type === 'release'));

assert.equal(c.formatScheduleDate({ date: '2027-02-26', endDate: '2027-02-28' }, '2026-12-02'), '2027年2月26日（金）～2月28日（日）');
assert.equal(c.scheduleCountdown({ date: '2026-12-05' }, '2026-12-02'), 'あと3日');
assert.equal(c.scheduleCountdown({ date: '2026-12-01', endDate: '2026-12-03' }, '2026-12-02'), '開催中');
assert.equal(c.scheduleCountdown({ date: '2026-11-01' }, '2026-12-02'), '終了');

// Rotation: printed in a leaving set and in no set that stays (expansions and core sets since the oldest leaving one).
const rotation = { id: 'r', format: 'standard', leavingSets: ['woe', 'dsk'] };
const query = c.rotationQuery(rotation, sets);
assert.equal(query, 'legal:standard -t:basic (in:woe or in:dsk) -in:fdn -in:nau -in:old');
const rotating = { oracleIds: ['o-leaves', 'o-split'], names: ['old name only'] };
const impact = c.rotationImpact(rotation, rotating, [
  { oracleId: 'o-leaves', name: 'Leaves', quantity: 2 }, { oracleId: 'o-leaves', name: 'Leaves', quantity: 1 },
  { oracleId: 'o-stays', name: 'Stays', quantity: 4 }, { name: 'Old Name Only', quantity: 1 }, { oracleId: 'o-split', name: 'Split', quantity: 0 },
], [
  { name: 'Std', format: 'スタンダード', entries: [{ section: 'main', quantity: 4, card: { oracleId: 'o-leaves', name: 'Leaves' } }, { section: 'maybe', quantity: 2, card: { oracleId: 'o-split', name: 'Split' } }, { section: 'main', quantity: 4, card: { oracleId: 'o-stays', name: 'Stays' } }] },
  { name: 'Clean', format: 'スタンダード', entries: [{ section: 'main', quantity: 4, card: { oracleId: 'o-stays', name: 'Stays' } }] },
  { name: 'Modern', format: 'モダン', entries: [{ section: 'main', quantity: 4, card: { oracleId: 'o-leaves', name: 'Leaves' } }] },
]);
assert.deepEqual(JSON.parse(JSON.stringify(impact.owned.map(row => [row.card.name, row.quantity]))), [['Leaves', 3], ['Old Name Only', 1]], 'lots add up; 0 copies and staying cards are left out');
assert.equal(impact.formatDeckCount, 2, 'only decks of that format count');
assert.deepEqual(JSON.parse(JSON.stringify(impact.decks.map(result => [result.deck.name, result.cards.map(row => [row.card.name, row.quantity])]))), [['Std', [['Leaves', 4]]]], '候補 is left out');
console.log('PASS: the schedule lists releases, events and own plans, and a rotation finds the cards it takes.');
