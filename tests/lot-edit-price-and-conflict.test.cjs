// Editing a Japanese lot keeps the English printing's reference price, and a save that met another screen's newer
// data does not announce "saved".
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const pick = (from, to) => code.slice(code.indexOf(from), code.indexOf(to, code.indexOf(from)));
const c = {};
vm.createContext(c);
vm.runInContext(pick('const ENGLISH_PRICE_FIELDS', 'async function saveSelectedCardQuantity') + '\nthis.keep=keepEnglishPriceFallback;', c);

const before = { priceUsd: '2.50', priceUsdSource: 'scryfall', priceUsdFromEnglish: true, priceUsdFoil: '9.00', priceUsdFoilSource: 'scryfall', priceUsdFoilFromEnglish: false };
// What compactCard gives for a Japanese printing: no dollar prices.
const edited = c.keep({ priceUsd: null, priceUsdSource: '', priceUsdFromEnglish: false, priceUsdFoil: null, priceUsdFoilSource: '', priceUsdFoilFromEnglish: false }, before);
assert.equal(edited.priceUsd, '2.50', 'the borrowed English price stays');
assert.equal(edited.priceUsdFromEnglish, true);
assert.equal(edited.priceUsdFoil, null, "a price that was the printing's own is not kept over the new data");
const ownPrice = c.keep({ priceUsd: '3.00', priceUsdSource: 'scryfall', priceUsdFromEnglish: false }, before);
assert.equal(ownPrice.priceUsd, '3.00', "a printing's own new price wins");

// persist() returns false on a conflict: these saves stop before their success message.
assert.match(code, /if \(!\(await persist\(\["collection"\]\)\)\) \{\n\s+showInlineStatus\(els\.cardActionStatus, "別の画面で保存された内容/);
assert.match(code, /if \(!\(await persist\(\)\)\) return;\n  els\.deckDialog\.close\(\); renderDecks\(\); showToast\("デッキを保存しました"\);/);
assert.match(code, /if \(!\(await persist\(\)\)\) return;\n  els\.deckDialog\.close\(\); renderDecks\(\); showToast\("デッキを削除しました"\);/);
assert.match(code, /if \(!saved\) \{ \$\("#copyDeckStatus"\)/);
assert.match(code, /if \(saved\) showToast\(failedSearches\n/);
console.log('PASS: lot edits keep the English reference price; conflicted saves do not say saved.');
