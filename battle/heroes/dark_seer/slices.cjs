'use strict';
const assert=require('node:assert/strict');
const wall='dark_seer_wall_of_replica';
module.exports={
 samples:[
  [10,'9169999913',2766500,2767067,wall]
 ],
 check({key,id,index,at,b,start}){
  if(key===wall){
   const [zone]=b.regions;
   assert.ok(zone[9]&4096);
   index.p.overrides['skill:'+wall]=true;
   const area=at(2767).areas.find(z=>z.key===wall);
   assert.equal(area.shape,2);
   assert.ok(Math.abs(Math.hypot(area.axis[0]-area.point[0],area.axis[1]-area.point[1])-1360)<2);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
