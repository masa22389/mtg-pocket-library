// The deck editor's 別イラスト・収録版 list folds plain English-only printings under 日本語, like the card screen.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(require('path').join(__dirname, '..', 'app.js'), 'utf8');

test('deck editor printings list folds plain English-only printings', () => {
  const c = vm.createContext({});
  vm.runInContext(code.slice(code.indexOf('const ORDINARY_PROMO_TYPES'), code.indexOf('function renderVariantGallery(')), c);
  vm.runInContext(code.slice(code.indexOf('function deckEntryVariantView('), code.indexOf('function renderDeckEntryVariantGallery(')), c);
  const ja = { id: 'ja1', lang: 'ja' };
  const plain = { id: 'en1', lang: 'en', _noLanguagePrint: 'ja' };
  const promo = { id: 'en2', lang: 'en', promo: true, _noLanguagePrint: 'ja' };
  const all = [ja, plain, promo];
  let view = c.deckEntryVariantView(all, 'ja1', false);
  assert.deepStrictEqual(view.variants.map(card => card.id), ['ja1', 'en2']);
  assert.equal(view.missing, 1);
  view = c.deckEntryVariantView(all, 'ja1', true);
  assert.deepStrictEqual(view.variants.map(card => card.id), ['ja1', 'en1', 'en2']);
  view = c.deckEntryVariantView(all, 'en1', false);
  assert.ok(view.variants.some(card => card.id === 'en1'), 'the printing in the deck stays listed');
  view = c.deckEntryVariantView([plain], 'x', false);
  assert.deepStrictEqual(view.variants.map(card => card.id), ['en1'], 'opens by itself when nothing Japanese exists');
  assert.ok(code.slice(code.indexOf('function renderDeckEntryVariantGallery('), code.indexOf('function replaceDeckEntryVariant(')).includes('deckEntryVariantView('));
  console.log('PASS: deck editor printings list folds plain English-only printings under 日本語.');
});
