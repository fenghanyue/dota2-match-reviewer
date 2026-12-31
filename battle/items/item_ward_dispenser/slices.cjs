'use strict';
const assert=require('node:assert/strict');
const ward='item_ward_dispenser';
module.exports={
 samples:[
  [25,'9165034472',31100,35900,ward],
  [26,'9165034472',72100,73000,ward]
 ],
 check({key,id,d,index,at,b,start}){
  if(key===ward){
   index.p.overrides['item:'+key]=true;
   const [z]=b.regions,c=b.casts[z[2]],team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
   assert.equal(b.regions.length,1);
   const placed=(ms,view)=>at(ms/1000,view).areas.filter(x=>x.key===key);
   if(start<50000){
    assert.ok(at(31.167).casts.some(x=>x.switchWard));
    assert.equal(placed(31167).length,0);
    assert.equal(placed(35599).length,0);
    assert.equal(placed(35600)[0]?.unitKey,'npc_dota_sentry_wards');
   }else assert.equal(placed(72133)[0]?.unitKey,'npc_dota_observer_wards');
   assert.equal(placed(z[0],team)[0]?.owner,z[3]);
   assert.equal(placed(z[0],enemy).length,0);
   assert.equal(placed(z[1]).length,0);
   index.p.layers.items=false;
   assert.equal(placed(z[0]).length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
