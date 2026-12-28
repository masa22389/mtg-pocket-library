// Gives two-part cards (split, flip, Adventure, Omen, Room…) their whole Japanese name, "前半 // 後半", in identities.json.
// Names come from the app's own Japanese indexes. Run after those change: node scanner/tools/add-two-part-names.mjs
import fs from 'node:fs';
const root=new URL('../../',import.meta.url),file=new URL('scanner/data/identities.json',root);
const japanese=text=>/[ぁ-んァ-ヶ一-龯]/u.test(text),whole=name=>name.includes(' // ')&&name.split(' // ').every(japanese);
const names=new Map(),main=new Map();
for(const index of ['mtg-jp-card-index.js','mtgjson-jp-search-index.js']){
 const text=fs.readFileSync(new URL(index,root),'utf8');
 for(const item of JSON.parse(text.slice(text.indexOf('['),text.lastIndexOf(']')+1))){if(item.mainJaName)main.set(item.oracleId,item.mainJaName);for(const raw of item.jaNames||[]){
  const name=raw.replace(/（[^）]*）/g,'').trim();if(item.oracleId&&whole(name)&&!names.has(item.oracleId))names.set(item.oracleId,name);
 }}
}
const identities=JSON.parse(fs.readFileSync(file,'utf8'));let added=0;
for(const card of identities){
 // The main name of a card with several Japanese names goes first: the scanner shows the first Japanese one.
 if(main.has(card.oracleId))card.aliases=[main.get(card.oracleId),...(card.aliases||[]).filter(name=>name!==main.get(card.oracleId))];
 const name=names.get(card.oracleId);
 if(!card.name.includes(' // ')||!name||name.split(' // ').length!==card.name.split(' // ').length||(card.aliases||[]).some(whole))continue;
 (card.aliases??=[]).push(name);added++;
}
fs.writeFileSync(file,JSON.stringify(identities));console.log(added,'whole Japanese names added');
