'use strict';
const assert=require('node:assert/strict');
const arrow='mirana_arrow';
module.exports={
 samples:[
  [14,'9166159915',2913600,2913833,arrow]
 ],
 check({key,id,index,at,b,start}){
  if(key===arrow){
   index.p.overrides['skill:'+key]=true;
   const [f]=b.flights;
   assert.ok(f[20]&4096);
   assert.deepEqual(f.slice(18,20),[115,115]);
   assert.equal(at(f[0]/1000).flights.length,1);
   assert.deepEqual([...at(f[0]/1000).flights[0].cone.slice(2)],[115,115]);
   assert.equal(at((f[1]-1)/1000).flights.length,1);
   assert.equal(at(f[1]/1000).flights.length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
