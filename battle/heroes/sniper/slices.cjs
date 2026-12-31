'use strict';
const assert=require('node:assert/strict');
const shot='sniper_shrapnel';
module.exports={
 samples:[
  [7,'9169799958',651000,662000,shot]
 ],
 check({key,id,d,at,b,start}){
  if(key===shot){
   const [z]=b.regions;
   assert.equal(d.heroNames[b.casts[0][2]],'rubick');
   assert.ok(b.casts[0][10]&1);
   assert.ok(z[9]&16384);
   assert.equal(z[19],0);
   assert.equal(z[6],491);assert.equal(z[20],z[21]);
   const area=t=>at(t).areas.find(a=>a.key===key);
   assert.equal(area((z[18]-1)/1000).radius,0);
   assert.equal(area(z[18]/1000).radius,491);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
