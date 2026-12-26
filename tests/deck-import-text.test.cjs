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
test('the set and number are read from each notation', () => {
  const parts = text => c.parseDeckImportText(text).rows.map(row => [row.name, row.set, row.number].join('|')).join();
  assert.equal(parts('4 Lightning Bolt (M10) 146 *F*'), 'Lightning Bolt|m10|146');
  assert.equal(parts('3 [FDN:280] Forest'), 'Forest|fdn|280');
  assert.equal(parts('4 稲妻 (M10)'), '稲妻|m10|');
  assert.equal(parts('1 Opt (DAR) 60'), 'Opt|dom|60');
  assert.equal(parts('2 [XXX:0] Seance'), 'Seance||');
  assert.equal(parts("1 Erase (Not the Urza's Legacy One)"), "Erase (Not the Urza's Legacy One)||");
});
test('the named edition is used only for the right card, in the list\'s language', async () => {
  const card = (name, set, collector_number, lang = 'en', printed_name) => ({ name, set, collector_number, lang, printed_name });
  const asked = [];
  let searched = [], collected = [];
  const e = vm.createContext({
    isJapanese: text => /[\u3040-\u30ff\u4e00-\u9fff]/.test(text), escapeScryfallText: text => text, applyJpIndexToCard: item => item,
    deckImportNames: name => [name], sectionLabel: () => 'メイン',
    // The local Japanese index knows both names.
    deckImportCardMatches: (item, names) => names.some(name => [item.name, item.printed_name, { 'Opt': '選択', 'Lightning Bolt': '稲妻' }[item.name]].includes(name)),
    fetchScryfallSearch: async query => { asked.push(query); return { ok: true, data: { data: searched } }; },
    fetchScryfallCollection: async ids => { asked.push(ids.map(id => id.set + id.collector_number).join()); return { ok: true, json: async () => ({ data: collected }) }; },
  });
  const pick = (from, to) => code.slice(code.indexOf(from), code.indexOf(to, code.indexOf(from)));
  vm.runInContext(pick('class DeckImportSearchError', 'const waitMs =') + pick('function deckImportMemo(', '// Returns "" when the deck'), e);
  const rows = [{ name: '稲妻', set: 'm10', number: '146' }, { name: '選択', set: 'xln', number: '65' }, { name: 'Opt', set: 'dom', number: '60' }, { name: 'Opt', set: 'm10', number: '1' }, { name: 'Opt', set: '', number: '' }];
  searched = [card('Lightning Bolt', 'm10', '146', 'ja', '稲妻')];
  collected = [card('Opt', 'xln', '65'), card('Opt', 'dom', '60'), card('Ajani', 'm10', '1')];
  const found = new Map();
  await e.findDeckImportPrintings(rows, found, search => search());
  assert.deepEqual(rows.map(row => found.get(row) ? found.get(row).set + found.get(row).lang : '-'), ['m10ja', 'xlnen', 'domen', '-', '-']);
  assert.equal(asked.length, 2, 'one request per language'); assert.equal(asked[1], 'xln65,dom60,m101');
  assert.equal(e.deckImportEditionNote(rows[0], found.get(rows[0])), '');
  assert.match(e.deckImportEditionNote(rows[1], found.get(rows[1])), /英語版にしました/);
  assert.equal(e.deckImportEditionNote(rows[3], card('Opt', 'inv', '64')), '指定の版（M10 1）が見つからず、INV 64 にしました');
  assert.equal(e.deckImportEditionNote(rows[4], card('Opt', 'inv', '64')), '');
  assert.match(e.deckImportMemo('x', [], [], [{ quantity: 4, name: 'Opt', section: 'main', note: 'N' }]), /リストと違う版で入れたカード:\n- 4 Opt（メイン）: N/);
  // Set only: found by name, then that set's printing in the list's language.
  e.findCardForDeckImport = async () => card('Opt', 'inv', '64');
  searched = [card('Opt', 'xln', '65'), card('Opt', 'xln', '65', 'ja', '選択')];
  assert.equal((await e.findDeckImportRowCard({ name: '選択', set: 'xln' }, async () => {})).lang, 'ja');
  assert.equal((await e.findDeckImportRowCard({ name: 'Opt', set: 'xln' }, async () => {})).lang, 'en');
  searched = [];
  assert.equal((await e.findDeckImportRowCard({ name: 'Opt', set: 'zzz' }, async () => {})).set, 'inv');
});
