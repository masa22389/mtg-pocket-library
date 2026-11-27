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
  '\nthis.find=findCardForDeckImport;this.DeckImportSearchError=DeckImportSearchError;this.readable=readableErrorMessage;', c);
(async () => {
  answer = { ok: true, data: { data: [{ name: 'Opt' }] } };
  assert.equal((await c.find('Opt')).name, 'Opt');
  answer = { ok: false, error: { status: 404, details: 'No cards found' } };
  assert.equal(await c.find('Nonexistent'), null, 'Scryfall 404 is a plain "not found"');
  answer = { ok: false, error: { details: 'Scryfallへの通信に失敗しました。' } };
  await assert.rejects(c.find('Opt'), error => error instanceof c.DeckImportSearchError, 'a failed connection is reported as such');
  answer = { ok: false, error: { status: 429, details: 'Too many requests' } };
  await assert.rejects(c.find('Opt'), error => error instanceof c.DeckImportSearchError);
  assert.match(code, /if \(!\(error instanceof DeckImportSearchError\)\) throw error;\n\s+failedSearches\+\+;\n\s+skipped\.push\(\{ \.\.\.row, reason: "通信エラーのため検索できませんでした" \}\);/);
  // Error text: the app's Japanese messages pass, browser ones are replaced.
  assert.equal(c.readable(new Error('カードが見つかりませんでした')), 'カードが見つかりませんでした');
  assert.match(c.readable(new TypeError('Failed to fetch')), /通信状態を確認/);
  assert.equal(c.readable(new SyntaxError('Unexpected token <'), '検索に失敗しました'), '検索に失敗しました');
  assert.doesNotMatch(code, /textContent = (err|error)\.message;/, 'no raw error text is put on screen');
  console.log('PASS: deck import reports failed searches, and errors are shown in Japanese.');
})().catch(error => { console.error(error); process.exit(1); });
