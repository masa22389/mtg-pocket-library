// Startup builds the hand-made Japanese index first and the MTGJSON part afterwards in slices. The finished maps
// must be exactly what building everything at once gives, and searches wait for them.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const names = ['normalizeDisplayName', 'normalizeCardName', 'stripJapaneseReadings', 'normalizeAliasKey', 'isJapanese', 'pushUniqueTarget',
  'indexJpItem', 'addJpAliasTargets', 'buildJpSearchIndexes', 'completeJpSearchIndexes', 'betterJapaneseIndexItem', 'jpIndexCardTitles', 'jpIndexNames',
  'scoreJapaneseDisplayName', 'sortJapaneseDisplayNames', 'localizeJapaneseFaceNames'];
function context() {
  const c = { window: {}, setTimeout, console };
  vm.createContext(c);
  for (const file of ['mtg-jp-card-index.js', 'mtgjson-jp-search-index.js']) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), c);
  c.MTG_JP_CARD_INDEX = c.window.MTG_JP_CARD_INDEX;
  c.MTGJSON_JP_SEARCH_INDEX = c.window.MTGJSON_JP_SEARCH_INDEX;
  c.JP_CARD_SEARCH_INDEX = [...c.MTG_JP_CARD_INDEX, ...c.MTGJSON_JP_SEARCH_INDEX];
  for (const name of ['JP_INDEX_BY_SCRYFALL_ID', 'JP_INDEX_BY_ORACLE_ID', 'JP_INDEX_BY_EN_NAME', 'JP_STANDALONE_NAMES', 'JP_ALIAS_TARGETS_EXACT', 'JP_ALIAS_TARGET_CACHE']) c[name] = new Map();
  for (const name of names) {
    let start = code.indexOf(`function ${name}(`);
    assert(start >= 0, name);
    if (code.slice(start - 6, start) === 'async ') start -= 6;
    const lineEnd = code.indexOf('\n', start);
    const end = code.slice(start, lineEnd).trimEnd().endsWith('}') ? lineEnd : code.indexOf('\n}', start) + 2;
    vm.runInContext(code.slice(start, end), c);
  }
  return c;
}
const dump = c => JSON.stringify(['JP_INDEX_BY_SCRYFALL_ID', 'JP_INDEX_BY_ORACLE_ID', 'JP_INDEX_BY_EN_NAME', 'JP_STANDALONE_NAMES', 'JP_ALIAS_TARGETS_EXACT']
  .map(name => [...c[name]].map(([key, value]) => [key, typeof value === 'object' && !Array.isArray(value) ? c.JP_CARD_SEARCH_INDEX.indexOf(value) : value])));
(async () => {
  const whole = context();
  whole.buildJpSearchIndexes();
  const staged = context();
  staged.buildJpSearchIndexes(staged.MTG_JP_CARD_INDEX);
  staged.JP_ALIAS_TARGET_CACHE.set('stale', ['x']);
  await staged.completeJpSearchIndexes(staged.MTGJSON_JP_SEARCH_INDEX);
  assert.ok(whole.JP_ALIAS_TARGETS_EXACT.size > 30000);
  assert.equal(dump(staged), dump(whole), 'the staged build ends with the same maps');
  assert.equal(staged.JP_ALIAS_TARGET_CACHE.size, 0, 'alias lookups cached during the build are dropped');
  assert.match(code, /buildJpSearchIndexes\(MTG_JP_CARD_INDEX\);\nconst jpIndexReady = /);
  assert.match(code, /async function fetchSearchCandidates\([^)]*\) \{\n  await jpIndexReady;/);
  assert.match(code, /async function fetchCompleteSetCandidates\([^)]*\) \{\n  await jpIndexReady;/);
  console.log('PASS: the Japanese index built in stages matches the whole build, and searches wait for it.');
})().catch(error => { console.error(error); process.exit(1); });
