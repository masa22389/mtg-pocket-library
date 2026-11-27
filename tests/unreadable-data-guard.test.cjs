// Saved user data that cannot be read is shown as empty but never saved over; a forced save (restoring a backup) may.
// And the app's own startup errors are told apart from storage that never opened.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), storage = fs.readFileSync(path.join(root, 'storage.js'), 'utf8');
const pick = (from, to) => code.slice(code.indexOf(from), code.indexOf(to, code.indexOf(from)));
const KEYS = { collection: 'c', decks: 'd', purchases: 'p', favoriteGroups: 'f', fx: 'x', priceCache: 'pc' };
const saved = new Map([['c', '[{"id":"a"'], ['d', '{"not":"a list"}'], ['p', 'null'], ['f', '[]'], ['x', '{"usdJpy":150}']]);
const writes = [];
const c = {
  KEYS, state: {}, writes, priceSourceMode: () => '',
  appStorage: { getItem: key => saved.get(key) ?? null, writeBatch: async entries => { writes.push(...entries.map(([key]) => key)); for (const [key, value] of entries) saved.set(key, value); } },
};
vm.createContext(c);
vm.runInContext(pick('const GUARDED_DATA_KEYS', 'const VARIANT_RENDER_LIMIT') + pick('function read(', 'const UNREADABLE_LABELS') + pick('async function persist(', '// Another screen') + '\nthis.read=read;this.persist=persist;this.unreadableKeys=unreadableKeys;', c);
assert.deepEqual([...c.read('c', [])], [], 'broken JSON reads as empty');
assert.deepEqual([...c.read('d', [])], [], 'an object where a list belongs reads as empty');
assert.deepEqual([...c.read('p', [])], [], 'a saved null is simply empty, not broken');
assert.equal(c.read('x', {}).usdJpy, 150);
assert.equal(c.read('missing', 'fallback'), 'fallback');
assert.deepEqual([...c.unreadableKeys].sort(), ['c', 'd'], 'only the broken data keys are held');
(async () => {
  Object.assign(c.state, { collection: [], decks: [], fx: { usdJpy: 151 }, purchases: [], favoriteGroups: [], priceCache: {} });
  await c.persist(['collection', 'decks', 'fx']);
  assert.deepEqual(writes, ['x'], 'the unreadable collection and decks are not saved over; other fields still save');
  assert.equal(saved.get('c'), '[{"id":"a"', 'the broken original stays for recovery');
  await c.persist(['collection'], { force: true });
  assert.deepEqual(writes, ['x', 'c'], 'restoring a backup (a forced save) replaces it');
  assert.equal(c.unreadableKeys.has('c'), false, 'and lifts the hold');
  // Startup: storage that opened but an app error gets its own message, with a reload button.
  assert.match(storage, /const showAppStartupError = error =>/);
  assert.match(storage, /window\.mtgStorage = \{ready, showStartupError, showAppStartupError, showDataWarning, persisted\};/);
  assert.match(code, /startMtgApp\(\)\.catch\(error => window\.mtgStorage\.ready\.then\(\(\) => \(window\.mtgStorage\.showAppStartupError/);
  assert.match(code, /async function savePurchaseTransfer\(next\) \{\n  if \(unreadableKeys\.has\(KEYS\.collection\)/);
  console.log('PASS: unreadable saved data is held, not overwritten, and startup errors are told apart.');
})().catch(error => { console.error(error); process.exit(1); });
