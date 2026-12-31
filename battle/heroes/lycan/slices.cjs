'use strict';
const assert=require('node:assert/strict');
const wolf='lycan_summon_wolves';
module.exports={
 samples:[
  [31,'9167647966',28300,29100,wolf],
  [32,'9167647966',944900,945500,wolf]
 ],
 check({key,id,index,at,b,start}){
  if(key===wolf){
   index.p.overrides['skill:'+key]=true;
   const active=ms=>at(ms/1000).areas.filter(z=>z.key===key&&z.unit);
   const created=z=>Math.max(z[0],z[22]??z[0]);
   const [c]=b.casts,units=active(created(b.regions[0]));
   assert.equal(units.length,c[10]&4?3:2);
   assert.equal(new Set(units.map(z=>z.owner)).size,units.length);
    assert.ok(units.every(x=>x.unitKey===(c[10]&4?'npc_dota_lycan_wolf4':'npc_dota_lycan_wolf1')));
   for(const z of b.regions){
    const find=ms=>active(ms).find(x=>x.owner===z[3]);
    assert.equal(find(created(z)-1),undefined);
    if(z[11].length){
     const [ms,x,y]=z[11];
     assert.deepEqual([...find(ms).point],[x,y]);
    }
    assert.equal(find(z[1]),undefined);
   }
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
