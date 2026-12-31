'use strict';
const assert=require('node:assert/strict');
const cask='witch_doctor_paralyzing_cask';
module.exports={
 samples:[
  [3,'9167599923',84100,86400,cask]
 ],
 check({key,id,at,b,start}){
  if(key===cask){
   assert.deepEqual(b.hits.slice(0,4).map(h=>h[0]),[84833,85300,85767,86233]);
   const a=b.hits.map(h=>h[8]);
   assert.equal(a[0],a[2]);assert.equal(a[1],a[3]);assert.notEqual(a[0],a[1]);
   assert.equal(b.hits[1][3],-1);
   assert.ok(at(84.55).flights.some(f=>f.key===cask));
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
