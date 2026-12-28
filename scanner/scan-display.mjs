export function localizedScanName(identity,fallback=''){
 const japanese=n=>/[ぁ-んァ-ン一-龯]/u.test(n),names=(identity?.aliases||[]).map(n=>n.replace(/（[^）]*）/gu,'')).filter(japanese);
 // A two-part card is shown by both names when they are known in Japanese.
 return names.find(n=>n.includes(' // ')&&n.split(' // ').every(japanese))||names[0]||identity?.name||fallback;
}
export function unselectedJapaneseReference(row,display){
 if(row.confirmed||row.printId||(row.language||'ja')!=='ja')return null;
 return display.japaneseReferences?.[row.oracleId]||null;
}
