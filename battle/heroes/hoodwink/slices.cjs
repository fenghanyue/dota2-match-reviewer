'use strict';
const assert=require('node:assert/strict');
const net='hoodwink_bushwhack';
module.exports={
 samples:[
  [20,'9166189909',497600,498180,net],
  [21,'9166189909',2342700,2344350,net]
 ],
 check({key,id,index,at,b,start}){
  if(key===net){
   index.p.overrides['skill:'+key]=true;
   const [f]=b.flights,[z]=b.regions;
   assert.ok(z[9]&65536);
   const ms=start===497600?497667:2343934;
   assert.equal(f[1],ms);
   assert.equal(z[0],ms);
   assert.equal(at(ms/1000).flights.length,0);
   assert.equal(at((ms-1)/1000).flights.length,start===497600?0:1);
   assert.equal(at(ms/1000).areas[0]?.radius,start===497600?275:339);
   assert.equal(at((ms+275)/1000).areas.length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
