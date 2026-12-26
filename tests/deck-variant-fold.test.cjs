// Under 日本語, both 別イラスト・収録版 lists show Japanese printings only; the rest wait behind a button.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(require('path').join(__dirname, '..', 'app.js'), 'utf8');

test('the 日本語 printings lists never show an English printing unasked', () => {
  const c = vm.createContext({});
  vm.runInContext(code.slice(code.indexOf('function japanesePrintView('), code.indexOf('function renderVariantGallery(')), c);
  const ja = { id: 'ja1', lang: 'ja' };
  const plain = { id: 'en1', lang: 'en', _noLanguagePrint: 'ja' };
  const promo = { id: 'en2', lang: 'en', promo: true, _noLanguagePrint: 'ja' };
  const ids = view => view.variants.map(card => card.id).join();
  assert.equal(ids(c.japanesePrintView([ja, plain, promo], false)), 'ja1', 'promos are folded too');
  assert.equal(c.japanesePrintView([ja, plain, promo], false).missing, 2);
  assert.equal(ids(c.japanesePrintView([ja, plain, promo], true)), 'ja1,en1,en2');
  assert.equal(ids(c.japanesePrintView([plain], false)), '', 'nothing Japanese: a message and the button, not the English card');
  assert.equal(ids(c.japanesePrintView([{ id: 'e', lang: 'en' }], false)), 'e', 'the 英語 list is unchanged');
  assert.equal(c.emptyPrintListText('', 1), 'このカードの日本語版は見つかりませんでした');
  assert.equal(c.emptyPrintListText('ZEN', 8), '「ZEN」の日本語版は見つかりませんでした');
  assert.equal(c.emptyPrintListText('x', 0), '「x」に一致する収録版がありません');
  for (const name of ['renderVariantGallery', 'renderDeckEntryVariantGallery']) {
    const start = code.indexOf('function ' + name + '(');
    assert.ok(code.slice(start, code.indexOf('\n}', start)).includes('japanesePrintView('), name);
  }
});
