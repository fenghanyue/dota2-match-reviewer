'use strict';
const assert=require('node:assert/strict');
const cask='witch_doctor_paralyzing_cask';
module.exports=[
 {
  order: 30,
  ids: ['9167599923'],
  check({flights,hits,field,count}){
   count(cask,27);
   field(cask,'弹跳分段',flights(cask).filter(r=>r[12]===1200).length,101);
   field(cask,'含非英雄的命中落点',hits(cask).length,97);
   const h=hits(cask).slice(0,4);
   assert.deepEqual(h.map(r=>r[0]),[84833,85300,85767,86233]);
   assert.equal(h[0][8],h[2][8]);assert.equal(h[1][8],h[3][8]);assert.notEqual(h[0][8],h[1][8]);
   assert.equal(h[1][3],-1);
  }
 },
 {
  order: 47,
  ids: ['9166522899'],
  check({flights,field,count,unique}){
   count(cask,24);
   field(cask,'饰品弹道与施放配对',unique(flights(cask).map(f=>f[6]).filter(i=>i>=0)),24);
   field(cask,'饰品实测弹跳段',flights(cask).filter(f=>f[12]===1200).length,84);
  }
 }
];
