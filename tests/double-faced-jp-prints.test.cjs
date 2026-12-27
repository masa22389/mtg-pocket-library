// Scryfall has no Japanese record of the special versions (showcase, borderless, extended art) of many double-faced cards,
// so the index carries them: Gatherer's pictures, and Hareruya's for those Gatherer lacks.
const fs = require('node:fs'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
global.window = {};
require(path.join(root, 'mtg-jp-card-index.js'));
const images = JSON.parse(fs.readFileSync(path.join(root, 'scanner/data/japanese-images.json'), 'utf8'));
const expected = { ECL: 7, KHM: 17, LCC: 9, LCI: 19, MH3: 8, MID: 39, MOM: 8, NEO: 18, STX: 16, TLA: 10, VOW: 26, ZNR: 16 };
const rows = window.MTG_JP_CARD_INDEX.filter(row => expected[row.setCode] && row.images?.back && row.jaNames[0].includes(' // '));
const count = {};
for (const row of rows) {
  count[row.setCode] = (count[row.setCode] || 0) + 1;
  assert.ok(row.source === 'mtg-jp-card-gallery' || row.noScryfallJapanese, 'offered as a Japanese printing');
  for (const name of row.jaNames[0].split(' // ')) assert.match(name, /[぀-ヿ一-鿿]/);
  assert.deepEqual(images[`${row.setCode.toLowerCase()}:${row.collectorNumber}`]?.images, row.images);
}
assert.deepEqual(count, expected);
const urls = rows.flatMap(row => Object.values(row.images));
assert.equal(new Set(urls).size, urls.length, 'every printing has its own two pictures');
assert.equal(rows.find(row => row.setCode === 'ZNR' && row.collectorNumber === '336').jaNames[0], 'アガディームの覚醒 // 地下遺跡、アガディーム');
console.log('PASS: special versions of double-faced cards have their Japanese printings.');
