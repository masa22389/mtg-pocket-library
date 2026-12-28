import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const json=n=>JSON.parse(readFileSync(new URL('../'+n,import.meta.url)));
const japanese=s=>/[ぁ-んァ-ン一-龯]/u.test(s||'');

test('Star Trek sets are complete in every scanner catalogue',()=>{
 const coverage=json('coverage.json'),supplement=coverage.supplements.find(s=>s.sets.includes('trk'));
 assert.deepEqual(supplement.sets,['trk','trc','sds','ttrk','ttrc']);
 const prints=json('data/prints.json').filter(p=>supplement.sets.includes(p.set));
 const count={};for(const p of prints)count[p.set]=(count[p.set]||0)+1;
 // Scryfall paper prints on 2026-11-16 (TRK includes the 105 variants and 10 Klingon-language prints), plus TRK 450† added in v462.
 assert.deepEqual(count,{trk:587,trc:556,sds:30,ttrk:27,ttrc:14});
 assert.equal(prints.length,supplement.prints+1);
 const milo=new Set(json('data/milo-cards.json').map(c=>c.id)),fingerprinted=new Set(json('data/cards.json').map(c=>c.oracleId));
 const identities=new Map(json('data/identities.json').map(c=>[c.oracleId,c]));
 for(const p of prints){assert.ok(milo.has(p.id),p.set+' '+p.number);assert.ok(fingerprinted.has(p.oracleId),p.set+' '+p.number);assert.ok(identities.has(p.oracleId),p.set+' '+p.number);}
 // Cards printed in Japanese show their Japanese name in the scanner list.
 const kirk=prints.find(p=>p.set==='trk'&&p.number==='1');assert.ok(identities.get(kirk.oracleId).aliases.some(japanese));
});

test('Star Trek Japanese printings are known for the default printing choice',()=>{
 const display=json('data/print-display.json'),manifest=json('data/japanese-image-manifest.json');
 assert.ok(display.japanesePrintings.trk.length>=470);assert.ok(display.japanesePrintings.trc.length>=514);assert.equal(display.japanesePrintings.sds.length,30);
 assert.equal(display.sets.ttrc,'Star Trek Commander Tokens');
 for(const set of ['trk','trc','sds']){const bucket=json('data/'+manifest.sets[set].path.replace('./',''));assert.equal(Object.keys(bucket).length,manifest.sets[set].records);for(const row of Object.values(bucket)){assert.equal(row.language,'ja');assert.ok(row.images.normal.startsWith('https://cards.scryfall.io/'));}}
});

test('single printings added in v462 have a printing, fingerprint, detailed row and name each',()=>{
 const coverage=json('coverage.json'),added=coverage.supplements.filter(s=>s.printings);assert.equal(added.length,1);assert.equal(added[0].prints,197);
 const prints=json('data/prints.json'),find=(set,number)=>prints.find(p=>p.set===set&&p.number===number);
 const milo=new Set(json('data/milo-cards.json').map(c=>c.id)),cards=new Set(json('data/cards.json').map(c=>c.id)),names=new Map(json('data/identities.json').map(c=>[c.oracleId,c.name]));
 const tail=prints.slice(-197);assert.equal(new Set(tail.map(p=>p.id)).size,197);
 for(const p of tail){assert.ok(milo.has(p.id)&&cards.has(p.id)&&names.has(p.oracleId),p.set+' '+p.number);}
 for(const [set,number,name]of [['sld','7200','Solemn Simulacrum'],['slc','109','Beta Ray Bill'],['sld','2920','Shai-Hulud'],['slz','380','Shivan Dragon'],['mbc','66','Perforator Crocodile']])assert.equal(names.get(find(set,number).oracleId),name);
 // Both sides of a two-sided card can be scanned.
 const pathway=find('znr','288†');assert.ok(cards.has(pathway.id+'-face1')&&milo.has(pathway.id+'-face1'));
 // Adding single printings must not move a set's own release date (Secret Lair is a running set).
 assert.equal(json('data/print-display.json').releaseDates.ktk,'2023-12-12');
});
