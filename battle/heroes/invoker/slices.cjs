'use strict';
const assert=require('node:assert/strict');
const frost='invoker_ice_wall';
module.exports={
 samples:[
  [11,'9168299909',1735400,1743900,frost]
 ],
 check({key,id,index,at,b,start}){
  if(key===frost){
   index.p.overrides['skill:'+key]=true;
   const [z]=b.regions,area=ms=>at(ms/1000).areas.find(a=>a.key===key);
   assert.ok(z[9]&8192);
   assert.equal(z[6],150);assert.equal(z[24],0);
   assert.equal(area(z[14]-1),undefined);
   assert.equal(area(z[10]-1)?.warning,true);
   assert.equal(area(z[10])?.warning,false);
   assert.equal(area(z[10]+500)?.formation,300);
   assert.equal(area(z[1]),undefined);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
