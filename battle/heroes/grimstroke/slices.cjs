'use strict';
const assert=require('node:assert/strict');
const phantom='grimstroke_ink_creature';
module.exports={
 samples:[
  [22,'9167099869',1626100,1632900,phantom]
 ],
 check({key,id,index,at,b,start}){
  if(key===phantom){
   index.p.overrides['skill:'+key]=true;
   const f=b.flights.find(r=>r[0]===1631600);
   assert.ok(b.regions.some(z=>z[3]===f[7]&&z[1]===f[0]));
   assert.notEqual(f[16],b.casts[f[6]][6]);
   assert.equal(at(1631.6).flights.length,2);
   assert.equal(at(1632.567).flights.length,1);
   assert.equal(at(1632.867).flights.length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
