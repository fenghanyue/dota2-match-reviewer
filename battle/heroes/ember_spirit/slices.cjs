'use strict';
const assert=require('node:assert/strict');
module.exports={
 samples:[
  [33,'9168899849',2497700,2497900,'ember_spirit_fire_remnant']
 ],
 check({key,id,d,index,at,b,start,end}){
  if(key==='ember_spirit_fire_remnant'){
   // The official end precedes a tick-based estimate. The last position
   // must survive even when the previous packet's estimate is discarded.
   const z=b.regions.find(r=>r[9]&16);
   const endMs=Math.round(d.duration*1000);
   assert.equal(z[1],endMs+1);
   assert.deepEqual(z[11],[endMs,9838,10107,15]);
   index.p.overrides['skill:'+key]=true;
   const area=t=>at(t).areas.find(a=>a.key===key&&a.unit);
   assert.deepEqual([...area(d.duration).point],[9838,10107]);
   assert.equal(area((endMs+1)/1000),undefined);
   assert.notDeepEqual([...area((endMs-1)/1000).point],[9838,10107]);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
