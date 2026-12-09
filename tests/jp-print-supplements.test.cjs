// Hand-added Japanese printings with a shop picture (MID #221 信仰の繕い, BRO #163 ファイレクシアのドラゴン・エンジン) must be
// marked noScryfallJapanese, or the 日本語 printings list shows them in English. And English-only printings stay folded there.
const fs = require('node:fs'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
global.window = {};
require(path.join(root, 'mtg-jp-card-index.js'));
const index = window.MTG_JP_CARD_INDEX;
const shopPictures = index.filter(row => !/^mtg-jp-card-gallery/.test(row.source) && row.images?.normal && !row.images.normal.includes('scryfall.io'));
assert.ok(shopPictures.length >= 2);
for (const row of shopPictures) assert.equal(row.noScryfallJapanese, true, `${row.setCode} #${row.collectorNumber} adds a Japanese printing`);
const mid = index.find(row => row.setCode === 'MID' && row.collectorNumber === '221');
assert.equal(mid.oracleId, 'b997a982-09e1-4ae1-a972-3c2e5f101e8c', 'Faithful Mending’s oracle ID');
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const gallery = code.slice(code.indexOf('function renderVariantGallery('), code.indexOf('function updateVariantSelectionUi('));
assert.match(gallery, /const variants = showMissing \? matching : localized;/, 'English-only printings are hidden until asked for');
assert.match(gallery, /state\.showNoLanguagePrints \|\| !localized\.some\(card => !card\._noLanguagePrint\) \|\|/, 'they show when nothing else is listed');
assert.match(gallery, /const localized = matching\.filter\(card => !card\._noLanguagePrint \|\| isSpecialPrint\(card\)\);/, 'special printings are always listed');
// Special printings: bundle and Chocobo Track Foil, prerelease, serialized; not a plain English print or a Universes Beyond/booster fun tag alone.
const vm = require('node:vm'), c = {}; vm.createContext(c);
vm.runInContext(code.slice(code.indexOf('const ORDINARY_PROMO_TYPES'), code.indexOf('function renderVariantGallery(')), c);
assert.equal(c.isSpecialPrint({ promo_types: ['chocobotrackfoil', 'universesbeyond', 'ffvii'] }), true);
assert.equal(c.isSpecialPrint({ promo_types: ['ffxiv', 'universesbeyond', 'bundle'] }), true);
assert.equal(c.isSpecialPrint({ promo: true, promo_types: ['prerelease', 'datestamped'] }), true);
assert.equal(c.isSpecialPrint({ promo_types: ['serialized', 'headliner', 'universesbeyond'] }), true);
assert.equal(c.isSpecialPrint({ promo_types: ['universesbeyond', 'ffvii', 'boosterfun'] }), false);
assert.equal(c.isSpecialPrint({ name: 'Turn // Burn' }), false);
console.log('PASS: shop-picture Japanese printings are added, and English-only printings are folded in the 日本語 list.');
