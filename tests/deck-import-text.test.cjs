// Lists pasted into TXTインポート: Arena, Moxfield, Magic Online, XMage and Japanese notation.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const c = vm.createContext({});
vm.runInContext(code.slice(code.indexOf('const DECK_IMPORT_HEADINGS'), code.indexOf('function escapeScryfallText(')), c);
const read = text => { const r = c.parseDeckImportText(text); return r.rows.map(row => row.section[0] + row.quantity + ' ' + row.name).join('|') + (r.skipped.length ? ' skipped:' + r.skipped.map(item => item.line).join() : ''); };

test('Arena and Moxfield lists drop the set, number and foil mark', () => {
  assert.equal(read('About\nName Burn\n\nDeck\n4 Lightning Bolt (M10) 146\n4x Fire // Ice (MH2) 290 *F*\n\nSideboard\n2 Pyroblast'), 'm4 Lightning Bolt|m4 Fire // Ice|s2 Pyroblast');
  assert.equal(c.parseDeckImportText('About\nName Burn\n\nDeck\n4 Opt').name, 'Burn');
  assert.equal(read("1 Erase (Not the Urza's Legacy One)"), "m1 Erase (Not the Urza's Legacy One)", 'brackets in a name stay');
});
test('blank lines start the sideboard only in lists without headings', () => {
  assert.equal(read('4 Opt\n\n2 Duress'), 'm4 Opt|s2 Duress');
  assert.equal(read('クリーチャー (4)\n4 ラノワールのエルフ\n\n土地（20）\n20 森\n\nサイドボード\n2 帰化'), 'm4 ラノワールのエルフ|m20 森|s2 帰化');
  assert.equal(read('Commander\n1 Atraxa\n\n1 Sol Ring'), 'c1 Atraxa|m1 Sol Ring');
});
test('Japanese notation, XMage files and unreadable lines', () => {
  assert.equal(read('４　稲妻\n2枚 《渦まく知識》\n3《意志の力》\n島 x10'), 'm4 稲妻|m2 渦まく知識|m3 意志の力|m10 島');
  assert.equal(read('NAME:Test\n3 [FDN:280] Forest\nSB: 2 [XXX:0] Seance\nLAYOUT MAIN:(1,1)'), 'm3 Forest|s2 Seance');
  assert.equal(read('4 Opt\r\nこれはメモ\r\n// comment\r\n0 Island'), 'm4 Opt skipped:2,4');
  assert.equal(read(''), '');
});
test('every example in 読み取れる書式 is really readable', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const list = html.slice(html.indexOf('id="deckImportExamples"'), html.indexOf('</ul>', html.indexOf('id="deckImportExamples"')));
  assert.equal(read([...list.matchAll(/<code>(.+?)<\/code>/g)].map(match => match[1]).join('\n')), 'm4 稲妻|m4 Lightning Bolt|m2 渦まく知識|m10 島|m4 Lightning Bolt|m3 Forest');
  assert.equal(read(html.match(/id="deckImportSectionExample">([^<]+)</)[1]), 'c1 法務官の声、アトラクサ|m1 太陽の指輪|s2 紅蓮破');
});
