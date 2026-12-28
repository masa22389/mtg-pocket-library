// Some one-faced cards were printed or recorded under several Japanese names (old translations, misspellings).
// main-japanese-names.json holds the one to show; every name stays searchable. Run after the Japanese indexes are rebuilt:
//   node scripts/apply-main-japanese-names.mjs && node scanner/tools/add-two-part-names.mjs
import fs from "node:fs";
const names = new Map(JSON.parse(fs.readFileSync(new URL("main-japanese-names.json", import.meta.url), "utf8")).map(row => [row.oracleId, row.japanese]));
for (const [file, indent] of [["mtg-jp-card-index.js", 2], ["mtgjson-jp-search-index.js", 0]]) {
  const url = new URL(`../${file}`, import.meta.url), text = fs.readFileSync(url, "utf8");
  const start = text.indexOf("["), end = text.lastIndexOf("]") + 1, items = JSON.parse(text.slice(start, end));
  let count = 0;
  for (const item of items) {
    delete item.mainJaName;
    if (names.has(item.oracleId)) { item.mainJaName = names.get(item.oracleId); count += 1; }
  }
  fs.writeFileSync(url, text.slice(0, start) + JSON.stringify(items, null, indent) + text.slice(end));
  console.log(file, count);
}
