'use strict';
const assert=require('node:assert/strict');
const rain='abyssal_underlord_firestorm';
module.exports={
 samples:[
  [6,'9165679765',1827200,1835800,rain]
 ],
 check({key,id,d,at,b,start}){
  if(key===rain){
   const [z]=b.regions;
   assert.ok(z[9]&32);
   assert.equal(d.heroNames[b.casts[0][3]],'tiny');
   const xs=z[12];assert.ok(xs.length>=8);
   for(let j=0;j<xs.length;j+=4){
    const region=at(xs[j]/1000).areas.find(a=>a.key===rain);
    assert.ok(region);
    assert.deepEqual([...region.point],xs.slice(j+1,j+3));
    assert.equal(region.radius,xs[j+3]);
   }
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
