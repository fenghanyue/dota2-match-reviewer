'use strict';
const assert=require('node:assert/strict');
const book='item_demonicon';
module.exports={
 samples:[
  [30,'9167069905',3128700,3145200,book]
 ],
 check({key,id,index,at,b,start}){
  if(key===book){
   index.p.overrides['item:'+key]=true;
   const active=ms=>at(ms/1000).areas.filter(z=>z.key===key&&z.unit);
   const created=z=>z[0];
   const [c]=b.casts,units=active(created(b.regions[0]));
   assert.equal(units.length,4);
   assert.equal(new Set(units.map(z=>z.owner)).size,units.length);
    assert.equal(units.filter(z=>z.unitKey==='npc_dota_necronomicon_archer_3').length,2);
    for(const [ms,n] of [[3143199,4],[3143200,3],[3144334,2],[3144800,1],[3145134,0]])assert.equal(active(ms).length,n);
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
