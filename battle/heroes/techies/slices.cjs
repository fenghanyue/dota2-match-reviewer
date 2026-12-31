'use strict';
const assert=require('node:assert/strict');
const mine='techies_land_mines';
const sticky='techies_sticky_bomb';
module.exports={
 samples:[
  [28,'9165034472',106350,109500,sticky],
  [29,'9165034472',509600,511800,mine]
 ],
 check({key,id,index,at,b,start}){
  if(key===sticky||key===mine){
   index.p.overrides['skill:'+key]=true;
   const active=ms=>at(ms/1000).areas.filter(z=>z.key===key&&z.unit);
   const created=z=>z[0];
   const [c]=b.casts,units=active(created(b.regions[0]));
   assert.equal(units.length,1);
   assert.equal(new Set(units.map(z=>z.owner)).size,units.length);
   assert.equal(units[0].unitKey,key===mine?'npc_dota_techies_land_mine':'npc_dota_techies_remote_mine');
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
