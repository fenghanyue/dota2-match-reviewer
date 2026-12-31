'use strict';
const assert=require('node:assert/strict');
const rock='brewmaster_earth_hurl_boulder';
module.exports={
 samples:[
  [9,'9169999913',596900,598500,rock]
 ],
 check({key,id,d,index,at,b,start}){
  if(key===rock){
   const [cast]=b.casts,[flight]=b.flights;
   assert.equal(d.heroNames[cast[24]],'brewmaster');
   assert.equal(b.names[cast[23]],'npc_dota_brewmaster_earth_1');
   assert.equal(cast[2],-1);
   assert.equal(flight[7],cast[5]);
   assert.equal(flight[8],cast[7]);
   assert.equal(flight[12],800);
   assert.equal(flight[1],598433);
   index.p.overrides['skill:'+rock]=true;
   assert.equal(at(597.5).flights[0]?.actor,-1);
   assert.equal(at(598.433).flights.length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
