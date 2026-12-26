// Innistrad Remastered (INR) was printed in Japanese, but Scryfall lists it in English only: the index carries all
// 481 Japanese printings (#1-480 and the release promo #492) with the pictures of Wizards' own Gatherer.
const fs = require('node:fs'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
global.window = {};
require(path.join(root, 'mtg-jp-card-index.js'));
const inr = window.MTG_JP_CARD_INDEX.filter(row => row.setCode === 'INR');
const byNumber = new Map(inr.map(row => [row.collectorNumber, row]));
assert.equal(inr.length, 481);
assert.equal(byNumber.size, inr.length);
assert.equal(new Set(inr.map(row => row.scryfallId)).size, inr.length);
for (const number of [...Array.from({ length: 480 }, (_, index) => index + 1), 492]) assert.ok(byNumber.has(String(number)), `INR #${number}`);
assert.equal(byNumber.has('481'), false, 'no Japanese record of the movie poster cards #481-491 was found');
for (const row of inr) {
  assert.equal(row.source, 'mtg-jp-card-gallery', 'shown as a Japanese printing');
  assert.match(row.jaNames[0], /[぀-ヿ一-鿿]/);
  assert.equal(row.jaNames[0].includes(' // '), Boolean(row.images.back), `${row.collectorNumber} has a name and a picture for each face`);
}
// Gatherer links a variant's back to the normal version's picture; every printing must have its own.
const urls = inr.flatMap(row => Object.values(row.images));
assert.equal(new Set(urls).size, urls.length);
assert.deepEqual(['290', '291'].map(number => byNumber.get(number).jaNames[0]), ['島', '島']);
// The picture index and the picture loader know them too.
const images = JSON.parse(fs.readFileSync(path.join(root, 'scanner/data/japanese-images.json'), 'utf8'));
for (const row of inr) assert.deepEqual(images[`inr:${row.collectorNumber}`]?.images, row.images);
assert.match(fs.readFileSync(path.join(root, 'scanner/card-images.js'), 'utf8'), /'gatherer-static\.wizards\.com'/);
console.log('PASS: Innistrad Remastered has its Japanese printings.');
