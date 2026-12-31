'use strict';
const assert=require('node:assert/strict');
const healer='juggernaut_healing_ward';
module.exports={
 samples:[
  [27,'9165034472',371800,381500,healer]
 ],
 check({key,id,index,at,b,start}){
  if(key===healer){
   index.p.overrides['skill:'+key]=true;
   const active=ms=>at(ms/1000).areas.filter(z=>z.key===key&&z.unit);
   const created=z=>z[0];
   const [c]=b.casts,units=active(created(b.regions[0]));
   assert.equal(units.length,1);
   assert.equal(new Set(units.map(z=>z.owner)).size,units.length);
   assert.equal(units[0].unitKey,'npc_dota_juggernaut_healing_ward');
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
