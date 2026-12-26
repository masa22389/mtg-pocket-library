// Deck TXT import tells a failed search apart from a card that does not exist, and browser errors are shown in Japanese.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const pick = (from, to) => code.slice(code.indexOf(from), code.indexOf(to, code.indexOf(from)));
let answer;
const c = {
  isJapanese: () => false, deckImportNames: name => [name], escapeScryfallText: text => text,
  deckImportCardMatches: (card, names) => names.includes(card.name), applyJpIndexToCard: card => card,
  fetchScryfallSearch: async () => answer,
  fetchSearchCandidates: async () => answer.ok ? { cards: answer.data.data } : { cards: [], error: answer.error },
};
vm.createContext(c);
vm.runInContext(pick('function readableErrorMessage(', 'async function fetchScryfallSearch(') + pick('class DeckImportSearchError', 'function pushImportedDeckEntry(') +
  '\nthis.find=findCardForDeckImport;this.DeckImportSearchError=DeckImportSearchError;this.retry=deckImportWithRetry;this.pacer=deckImportPacer;this.readable=readableErrorMessage;', c);
(async () => {
  answer = { ok: true, data: { data: [{ name: 'Opt' }] } };
  assert.equal((await c.find('Opt')).name, 'Opt');
  answer = { ok: false, error: { status: 404, details: 'No cards found' } };
  assert.equal(await c.find('Nonexistent'), null, 'Scryfall 404 is a plain "not found"');
  answer = { ok: false, error: { details: 'Scryfallへの通信に失敗しました。' } };
  await assert.rejects(c.find('Opt'), error => error instanceof c.DeckImportSearchError, 'a failed connection is reported as such');
  answer = { ok: false, error: { status: 429, details: 'Too many requests' } };
  await assert.rejects(c.find('Opt'), error => error instanceof c.DeckImportSearchError);
// Refused or cut off: wait, then search the same card again.
  const run = async (answers, reachable, canceled = () => false) => {
    const waits = []; let calls = 0;
    c.fetchScryfallSearch = async () => answers[Math.min(calls++, answers.length - 1)];
    const result = await c.retry(() => c.find('Opt'), { onWait: (left, busy) => waits.push([left, busy]), isCanceled: canceled, reachable: async () => reachable, wait: async () => {} }).catch(error => error);
    return { result, calls, waits };
  };
  const lost = { ok: false, error: { details: 'Scryfallへの通信に失敗しました。' } }, found = { ok: true, data: { data: [{ name: 'Opt' }] } };
  let r = await run([lost, found], true);
  assert.equal(r.result.name, 'Opt'); assert.equal(r.waits.length, 31, 'longer than the 30 second lockout'); assert.deepEqual(r.waits[0], [31, true]);
  r = await run([lost, found], false);
  assert.equal(r.result.name, 'Opt'); assert.equal(r.waits.length, 5, 'a lost connection waits briefly');
  r = await run([lost], true);
  assert.equal(r.result.stop, true, 'gives up after two waits'); assert.equal(r.calls, 3);
  r = await run([{ ok: false, error: { status: 500 } }], true);
  assert.ok(r.result instanceof c.DeckImportSearchError); assert.equal(r.waits.length, 0, 'a server error is not waited for'); assert.ok(!r.result.stop);
  let checks = 0;
  r = await run([lost, found], true, () => ++checks > 3);
  assert.equal(r.result, null); assert.equal(r.calls, 1, 'closing the dialog ends the wait');
  // At most 2 searches a second.
  let clock = 1000; const starts = [], pace = c.pacer(async ms => { clock += ms; }, () => clock);
  for (let n = 0; n < 4; n++) { await pace(); starts.push(clock); clock += n === 2 ? 700 : 100; }
  assert.deepEqual(starts, [1000, 1500, 2000, 2700]);
  assert.match(code, /skipped\.push\(\{ \.\.\.row, reason: "通信エラーのため検索できませんでした" \}\);/);
  // Error text: the app's Japanese messages pass, browser ones are replaced.
  assert.equal(c.readable(new Error('カードが見つかりませんでした')), 'カードが見つかりませんでした');
  assert.match(c.readable(new TypeError('Failed to fetch')), /通信状態を確認/);
  assert.equal(c.readable(new SyntaxError('Unexpected token <'), '検索に失敗しました'), '検索に失敗しました');
  assert.doesNotMatch(code, /textContent = (err|error)\.message;/, 'no raw error text is put on screen');
  console.log('PASS: deck import reports failed searches, and errors are shown in Japanese.');
})().catch(error => { console.error(error); process.exit(1); });
