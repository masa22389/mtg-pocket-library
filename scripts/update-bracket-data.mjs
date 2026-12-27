// Builds mtg-bracket.js for the Commander bracket estimate: two-card combos (Commander Spellbook's public export),
// and the mass land denial and extra turn cards (Scryfall's tags, the ones Commander Spellbook uses too).
// The rules themselves are BRACKET_* in app.js: check them against the latest official announcement.
// Run: node scripts/update-bracket-data.mjs, then node scripts/update-asset-hashes.mjs. The export is 36 MB (830 MB unpacked), so it is read as a stream.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { createGunzip } from "node:zlib";
import { fileURLToPath } from "node:url";

const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEADERS = { "User-Agent": "MTGPocketLibrary/1.0", Accept: "*/*", "Accept-Encoding": "identity" };
const COMBOS_URL = "https://json.commanderspellbook.com/variants.json.gz";

// What a combo does, as the letters of BRACKET_EFFECTS in app.js.
const EFFECTS = [
  ["W", /\b(win|loses?) the game/i], ["Y", /draw the game/i], ["T", /infinite turns|extra turn/i], ["M", /\bmana\b/i],
  ["D", /damage|lifeloss|poison/i], ["B", /combat phases/i], ["K", /tokens/i], ["R", /card draw/i], ["L", /mill/i], ["G", /lifegain$/i], ["X", /lock/i],
];
export function effectCodes(names) {
  return EFFECTS.filter(([, pattern]) => names.some(name => pattern.test(name))).map(([code]) => code).slice(0, 3).join("");
}

// null: not a two-card combo that matters here. sure: it ends or decides the game with nothing else needed. The same
// distinction as Commander Spellbook's two_card_combo and contextual_two_card_combo rules.
export function twoCardCombo(variant) {
  const uses = variant.uses || [];
  if (uses.length !== 2 || uses.some(use => use.quantity !== 1 || !use.card.oracleId) || variant.requires?.length) return null;
  if (variant.status !== "OK" || variant.spoiler || !variant.legalities?.commander) return null;
  const statuses = variant.produces.map(item => item.feature.status), relevant = statuses.includes("S");
  if (!relevant && !statuses.includes("C")) return null;
  if (!relevant && variant.notablePrerequisites) return null;
  const main = variant.produces.filter(item => ["S", "C"].includes(item.feature.status)).map(item => item.feature.name);
  return { id: variant.id, cards: uses.map(use => use.card), commander: uses.map(use => use.mustBeCommander), sure: relevant && !variant.notablePrerequisites,
    effects: effectCodes(main), popularity: variant.popularity || 0 };
}

// Every object of the top-level "variants" list, without holding the whole file.
async function* variantsOf(stream) {
  let depth = 0, inString = false, escaped = false, parts = null;
  for await (const chunk of stream) {
    let start = 0;
    const found = [];
    for (let index = 0; index < chunk.length; index += 1) {
      const byte = chunk[index];
      if (inString) {
        if (escaped) escaped = false; else if (byte === 92) escaped = true; else if (byte === 34) inString = false;
      } else if (byte === 34) inString = true;
      else if (byte === 123 || byte === 91) { depth += 1; if (depth === 3 && byte === 123) { start = index; parts = []; } }
      else if (byte === 125 || byte === 93) {
        if (depth === 3 && parts) { parts.push(chunk.subarray(start, index + 1)); found.push(Buffer.concat(parts)); parts = null; }
        depth -= 1;
      }
    }
    if (parts) parts.push(Buffer.from(chunk.subarray(start)));
    for (const text of found) yield JSON.parse(text);
  }
}

async function loadCombos() {
  const response = await fetch(COMBOS_URL, { headers: HEADERS });
  if (!response.ok) throw new Error(`Commander Spellbook: HTTP ${response.status}`);
  let stream = Readable.fromWeb(response.body);
  // fetch unpacks it when the server says so (Content-Encoding).
  if (response.headers.get("content-encoding") !== "gzip") stream = stream.pipe(createGunzip());
  const combos = [];
  for await (const variant of variantsOf(stream)) { const combo = twoCardCombo(variant); if (combo) combos.push(combo); }
  return combos.sort((a, b) => b.popularity - a.popularity || a.id.localeCompare(b.id));
}

async function scryfall(query) {
  const cards = [];
  let url = `https://api.scryfall.com/cards/search?${new URLSearchParams({ q: query })}`;
  while (url) {
    const response = await fetch(url, { headers: HEADERS });
    if (!response.ok) throw new Error(`Scryfall ${query}: HTTP ${response.status}`);
    const page = await response.json();
    cards.push(...page.data);
    url = page.next_page;
    await new Promise(resolve => setTimeout(resolve, 550));
  }
  return cards;
}
// The rows of the app's card lists (banListRows in app.js), without the empty fields.
async function cardRows(tag) {
  const query = `otag:${tag} legal:commander`, english = await scryfall(`${query} lang:en`);
  const japanese = new Map((await scryfall(`${query} lang:ja`)).map(card => [card.oracle_id, card]));
  const front = card => card?.image_uris?.normal || card?.card_faces?.[0]?.image_uris?.normal || "";
  return english.map(card => {
    const ja = japanese.get(card.oracle_id);
    const row = { oracleId: card.oracle_id, name: card.name, id: card.id, image: front(card), jaName: ja?.printed_name || ja?.card_faces?.map(face => face.printed_name).filter(Boolean).join(" // "),
      jaId: ja?.id, jaSet: ja?.set, jaNumber: ja?.collector_number, jaImage: ja && !["placeholder", "missing"].includes(ja.image_status) ? front(ja) : "",
      walker: /Planeswalker/.test(card.type_line.split(" // ")[0]) };
    return Object.fromEntries(Object.entries(row).filter(([, value]) => value));
  }).sort((a, b) => a.name.localeCompare(b.name));
}

async function main() {
  const [combos, lists] = await Promise.all([loadCombos(), (async () => ({ landDenial: await cardRows("mass-land-denial"), extraTurns: await cardRows("extra-turn") }))()]);
  if (combos.length < 2000 || lists.landDenial.length < 80 || lists.extraTurns.length < 40) throw new Error(`Too little data: ${combos.length}/${lists.landDenial.length}/${lists.extraTurns.length}`);
  const indexes = new Map(), cards = [];
  const indexOf = card => {
    if (!indexes.has(card.oracleId)) { indexes.set(card.oracleId, cards.length); cards.push([card.oracleId, card.name]); }
    return indexes.get(card.oracleId);
  };
  // [card, card, 1 when it needs nothing else, effects, Commander Spellbook's id, which card must be the commander]
  const rows = combos.map(combo => {
    const row = [...combo.cards.map(indexOf), combo.sure ? 1 : 0, combo.effects, combo.id], commander = combo.commander.map((must, index) => (must ? index + 1 : 0)).reduce((sum, value) => sum + value, 0);
    return commander ? [...row, commander] : row;
  });
  const data = { checkedAt: new Date().toISOString().slice(0, 10), cards, combos: rows, ...lists };
  await writeFile(path.join(PROJECT_DIR, "mtg-bracket.js"), `// Generated by scripts/update-bracket-data.mjs. Combos: Commander Spellbook (commanderspellbook.com). Card lists: Scryfall.\nwindow.MTG_BRACKET = ${JSON.stringify(data)};\n`);
  console.log(`combos ${rows.length} (${rows.filter(row => row[2]).length} sure), cards ${cards.length}, land denial ${lists.landDenial.length}, extra turns ${lists.extraTurns.length}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
