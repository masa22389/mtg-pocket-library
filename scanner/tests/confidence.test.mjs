import test from 'node:test';import assert from 'node:assert/strict';
import {needsDetail,detailUnsure} from '../confidence.mjs';
test('a weak or missing fingerprint match asks for the detailed comparison',()=>{
 assert.equal(needsDetail([{distance:54}]),false);assert.equal(needsDetail([{distance:83}]),false);
 assert.equal(needsDetail([{distance:84}]),true);assert.equal(needsDetail([{distance:96}]),true);assert.equal(needsDetail([]),true);
});
test('a card missing from the catalogue is unsure; measured right answers are not',()=>{
 assert.equal(detailUnsure([{score:.528},{score:.5}]),true);assert.equal(detailUnsure([{score:.516},{score:.505}]),true);assert.equal(detailUnsure([]),true);
 for(const [a,b]of [[.576,.505],[.565,.5]])assert.equal(detailUnsure([{score:a},{score:b}]),true,'a wrong card led by under .08');
 for(const [a,b]of [[.573,.435],[.682,.542],[.631,.43],[.955,.651]])assert.equal(detailUnsure([{score:a},{score:b}]),false);
});
