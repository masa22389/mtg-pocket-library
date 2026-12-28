// Japanese printings that Scryfall lists in English only or with a wrong picture, found by set and number at Hareruya or the official gallery.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const read = name => JSON.parse(fs.readFileSync(path.join(__dirname, '../scanner/data', name), 'utf8'));
const rows = read('japanese-image-shop-prints.json'), images = read('japanese-images.json');
assert.ok(rows.length > 2300);
assert.equal(new Set(rows.map(row => row[0] + ':' + row[1])).size, rows.length, 'one row per print');
assert.equal(new Set(rows.map(row => row[4])).size, rows.length, 'no picture stands for two prints');
for (const [set, number, oracleId, name, url, page] of rows) {
  const key = set + ':' + number, record = images[key];
  assert.match(oracleId, /^[0-9a-f-]{36}$/, key);
  assert.match(page, /^https:\/\/(www\.hareruyamtg\.com\/ja\/products\/detail\/\d+|mtg-jp\.com\/products\/card-gallery\/\d+\/\d+\/)$/, key);
  // A shop picture is taken only when its own path marks it Japanese (the 15 RAV lands were read by eye).
  assert.ok(/^https:\/\/mtg-jp\.com\//.test(url) || /\/jp\/|(^|[\/_-])jp[_.A-Z0-9-]|_jpn?\./i.test(url) || (set === 'rav' && /\/product\//.test(url)), key + ' ' + url);
  assert.ok(record && record.oracleId === oracleId && record.images.normal, key + ' is offered by the app');
  if (name) assert.match(name, /[ぁ-んァ-ヶ一-龠]|V\.A\.T\.S\./, key);
}
const has = key => rows.some(row => row[0] + ':' + row[1] === key);
for (const key of ['eld:299', 'thb:308', 'iko:276', 'mul:66', 'eos:1', 'mid:184', 'who:606', 'grn:243', 'brc:29']) assert.ok(has(key), key);
// Scryfall has these in Japanese but with the picture of another card (FDN #355 showed the regular #258), so the shop's
// picture replaces it: every borderless FDN card, and basic lands and promos of FDN, BRO, 2XM, REX and RAV.
for (const [set, count] of [['fdn', 84], ['bro', 16], ['2xm', 2], ['rex', 2], ['rav', 15]]) assert.ok(rows.filter(row => row[0] === set).length >= count, set);
assert.match(images['fdn:355'].images.normal, /FDN\/single\/jp_6aa7a9530c\.jpg$/);
assert.equal(images['fdn:258'], undefined, 'the regular card keeps its own Scryfall picture');
