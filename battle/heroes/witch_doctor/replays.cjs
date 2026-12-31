'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9167599923'({b}){
  const cask='witch_doctor_paralyzing_cask';
  const first=b.flights.filter(f=>b.names[f[2]]===cask).sort((a,b)=>a[0]-b[0]);
  assert.equal(first.length,101);
  const hits=b.hits.filter(h=>b.names[h[1]]===cask).slice(0,4);
  assert.deepEqual(hits.map(h=>h[0]),[84833,85300,85767,86233]);
  assert.equal(hits[0][8],hits[2][8]);assert.equal(hits[1][8],hits[3][8]);assert.notEqual(hits[0][8],hits[1][8]);
  assert.equal(hits[1][3],-1);
 }
};
