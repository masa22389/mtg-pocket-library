// Builds mtg-ban-list.js: since when each card is banned, per format, and the Middle School card pool and ban list.
// Which cards are banned now comes live from Scryfall in the app; Scryfall has no dates, so those come from the
// announcement timeline on mtg.wiki (month precision) and premodernmagic.com's ban list posts. The card data here is
// MTGJSON's AtomicCards (one download with every card's legalities and printings).
// Run: node scripts/update-ban-list.mjs, read the "no date" lines, then node scripts/update-asset-hashes.mjs.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEADERS = { "User-Agent": "MTGPocketLibrary/1.0", Accept: "*/*" };
const TIMELINE_URL = "https://mtg.wiki/page/Banned_and_restricted_cards/Timeline";
const FORMATS = { standard: "Standard", pioneer: "Pioneer", modern: "Modern", legacy: "Legacy", commander: "Commander", pauper: "Pauper" };
const OFFENSIVE = new Set(["Invoke Prejudice", "Cleanse", "Stone-Throwing Devils", "Pradesh Gypsies", "Jihad", "Imprison", "Crusade"]);
const ANTE = new Set(["Amulet of Quoz", "Bronze Tablet", "Contract from Below", "Darkpact", "Demonic Attorney", "Jeweled Bird", "Rebirth", "Tempest Efreet", "Timmerian Fiends"]);
// Type 1.5 (now Legacy) began in 1996-05 with every card restricted or banned in Vintage or Standard at that time.
const LEGACY_START = ["Ancestral Recall", "Balance", "Black Lotus", "Channel", "Chaos Orb", "Demonic Tutor", "Falling Star", "Library of Alexandria", "Mind Twist", "Mox Emerald", "Mox Jet", "Mox Pearl", "Mox Ruby", "Mox Sapphire", "Sol Ring", "Time Walk", "Timetwister", "Wheel of Fortune"];
// https://premodernmagic.com/blog/category/ban-list/ lists every change since 2018-06; the rest are older.
const PREMODERN = { "Parallax Tide": "2026-01", "Land Tax": "2023-07", "Yawgmoth's Bargain": "2019-08" };
// https://www.eternalcentral.com/middleschoolrules/ (last updated 2023-05-01). It gives no dates.
const MIDDLE_SCHOOL_BANNED = ["Amulet of Quoz", "Balance", "Brainstorm", "Bronze Tablet", "Channel", "Dark Ritual", "Demonic Consultation", "Flash", "Goblin Recruiter", "Imperial Seal", "Jeweled Bird", "Mana Crypt", "Mana Vault", "Memory Jar", "Mind's Desire", "Mind Twist", "Rebirth", "Strip Mine", "Tempest Efreet", "Timmerian Fiends", "Tolarian Academy", "Vampiric Tutor", "Windfall", "Yawgmoth's Bargain", "Yawgmoth's Will"];
// The sets Middle School allows on top of Premodern's.
const MIDDLE_SCHOOL_SETS = ["por", "p02", "ptk", "s99", "s00", "ath", "brb", "btd", "dkm", "ptc", "wc97", "wc98", "wc99", "wc00", "wc01", "wc02", "wc03", "ren", "rin"];
const MIDDLE_SCHOOL_PROMOS = ["Arena", "Sewers of Estark", "Nalathni Dragon", "Giant Badger", "Windseeker Centaur"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

async function loadCards() {
  const response = await fetch("https://mtgjson.com/api/v5/AtomicCards.json.gz", { headers: HEADERS });
  if (!response.ok) throw new Error(`MTGJSON: HTTP ${response.status}`);
  const { data } = JSON.parse(gunzipSync(Buffer.from(await response.arrayBuffer())));
  // "Sol Ring // Sol Ring" is a two-faced printing of an ordinary card.
  return Object.entries(data).filter(([name]) => !name.includes(" // ") || new Set(name.split(" // ")).size > 1).map(([name, faces]) => ({
    name, legalities: faces[0].legalities || {}, type: faces[0].type || "", printings: faces[0].printings || [], text: faces.map(face => face.text || "").join("\n"),
  }));
}

// [{ month: "1999-09", format: "Legacy", text }]; a nested line keeps the format of the line above it.
export function parseTimeline(html) {
  const text = html.slice(html.indexOf('id="1994"')).replace(/<(script|style|sup)[\s\S]*?<\/\1>/g, "")
    .replace(/<h([23])[^>]*>/g, "\n#$1 ").replace(/<li[^>]*>/g, "\n- ").replace(/<\/(p|div|h\d|ul)>/g, "\n").replace(/<[^>]+>/g, "")
    .replace(/&#160;|&nbsp;/g, " ").replace(/&#39;|’/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
  const lines = [];
  let year = "1994", month = "", format = "";
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const heading = line.match(/^#([23]) (.*)$/);
    if (heading) {
      if (/^\d{4}/.test(heading[2])) { year = heading[2].slice(0, 4); month = ""; }
      else {
        const index = MONTHS.findIndex(name => heading[2].startsWith(name));
        if (index < 0 && heading[1] === "2") break;
        month = index < 0 ? "" : `${year}-${String(index + 1).padStart(2, "0")}`;
      }
      format = "";
      continue;
    }
    if (!line.startsWith("- ") || !month) continue;
    const named = line.slice(2).match(/^([A-Z][A-Za-z0-9',\- ()]+?):\s*(.*)$/);
    if (named && !/^Week \d/.test(named[1])) format = named[1];
    lines.push({ month, format, text: named ? named[2] : line.slice(2) });
  }
  return lines;
}

// allNames: "Fury" must not match inside "Phlage, Titan of Fire's Fury", so longer card names are blanked first.
export function banMonth(lines, format, name, allNames = []) {
  const front = name.split(" // ")[0];
  const longer = allNames.map(item => item.split(" // ")[0]).filter(item => item !== front && item.includes(front));
  let found = "";
  for (const line of lines) {
    if (!line.format.split(/,\s*|\s+and\s+/).includes(format)) continue;
    // A sentence ends at ". " before a capital letter that does not follow an initial (Phlage, Titan of Fire's Fury is fine).
    const text = longer.reduce((value, item) => value.replaceAll(item, "#"), line.text);
    for (const sentence of text.split(/\.(?:\s+(?=[A-Z])|$)/)) {
      const at = sentence.indexOf(front);
      if (at < 0 || /[A-Za-z]/.test(sentence[at + front.length] || "") || /[A-Za-z]/.test(sentence[at - 1] || "")) continue;
      if (/\bunbanned\b/.test(sentence)) found = "";
      else if (/\bbanned\b|ban list is/.test(sentence) || line.format === "Modern" && line.month === "2011-08") found = line.month;
    }
    if (format === "Modern" && line.month === "2011-08" && text.includes(front)) found = line.month;
  }
  return found;
}

async function main() {
  const lines = parseTimeline(await (await fetch(TIMELINE_URL, { headers: HEADERS })).text());
  const cards = await loadCards();
  const dates = {}, missing = [];
  for (const [key, label] of Object.entries(FORMATS)) {
    dates[key] = {};
    for (const card of cards.filter(item => item.legalities[key] === "Banned")) {
      const name = card.name;
      let entry;
      if (OFFENSIVE.has(name)) entry = ["2020-06", "offensive"];
      else if (/Conspiracy/.test(card.type)) entry = [key === "pauper" ? "" : "2014-06", "conspiracy"]; // the timeline names no Pauper date
      else if (ANTE.has(name)) entry = [key === "commander" ? "2005-04" : key === "legacy" ? "1996-05" : "", "ante"];
      else {
        const month = banMonth(lines, label, name, cards.map(item => item.name)) || (key === "legacy" && LEGACY_START.includes(name) ? "1996-05" : "");
        if (month) entry = [month];
        else if (/\b(sticker|attraction)/i.test(`${card.text} ${card.type}`) || card.printings.includes("UNF")) entry = ["2024-05", "sticker"];
        else { entry = [""]; missing.push(`${label}: ${name}`); }
      }
      dates[key][name] = entry;
    }
  }
  dates.premodern = Object.fromEntries(Object.entries(PREMODERN).map(([name, month]) => [name, [month]]));
  const sets = new Set(MIDDLE_SCHOOL_SETS.map(code => code.toUpperCase()));
  const extras = [...new Set([...cards.filter(card => !card.legalities.premodern && card.printings.some(code => sets.has(code))).map(card => card.name), ...MIDDLE_SCHOOL_PROMOS])].sort();
  const data = { checkedAt: new Date().toISOString().slice(0, 10), dates, middleSchool: { banned: MIDDLE_SCHOOL_BANNED, extraCards: extras } };
  await writeFile(path.join(PROJECT_DIR, "mtg-ban-list.js"), `// Generated by scripts/update-ban-list.mjs. dates: format -> English name -> [month banned, reason group]\nwindow.MTG_BAN_LIST = ${JSON.stringify(data)};\n`);
  for (const [key, list] of Object.entries(dates)) console.log(key, Object.keys(list).length);
  console.log("Middle School extra cards", extras.length);
  console.log(missing.length ? `no date:\n${missing.join("\n")}` : "every banned card has a date");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
