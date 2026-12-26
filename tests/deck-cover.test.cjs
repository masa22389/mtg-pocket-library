// Deck covers never keep Scryfall's 「Localized Image Not Available」 stand-in for older Japanese prints.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const results = {};
const c = vm.createContext({ URL, imageOf: card => card.image, cardLanguage: card => card?.language || '', window: { MtgCardImages: { resolve: async request => results[request.language] } } });
vm.runInContext(code.slice(code.indexOf('function deckCoverArtUrl('), code.indexOf('const deckCoverReplacements')), c);
const card = { set: 'MMQ', collectorNumber: '61', language: 'ja', image: 'https://cards.scryfall.io/normal/front/1/a/ja.jpg' };
const shop = { url: 'https://files.hareruyamtg.com/x.webp', source: 'hareruya', fallback: false };
const english = { url: 'https://cards.scryfall.io/normal/front/2/b/en.jpg?1', source: 'scryfall', fallback: false };
const run = (ja, en, item = card) => { results.ja = ja; results.en = en; return c.deckCoverReplacement(item); };

test('deck cover replaces a stand-in picture', async () => {
  const art = 'https://cards.scryfall.io/art_crop/front/2/b/en.jpg?1';
  assert.equal(await run(shop, english), art);
  assert.equal(await run({ url: '', fallback: true, reason: 'image-missing' }, english), art);
  assert.equal(await run(shop, { url: '', fallback: true, reason: 'not-available' }), shop.url, 'no English record: the Japanese picture');
  assert.equal(await run(null, english, { ...card, language: 'de' }), art, 'other languages have stand-ins too');
});
test('deck cover keeps a real picture or one that could not be checked', async () => {
  assert.equal(await run({ url: card.image, source: 'scryfall', fallback: false }, english), '');
  assert.equal(await run({ url: '', fallback: true, reason: 'unavailable' }, english), '');
  assert.equal(await run(shop, english, { ...card, language: 'en' }), '');
  assert.equal(await run(shop, english, { ...card, image: shop.url }), '', 'a shop picture is already Japanese');
});
