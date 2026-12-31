'use strict';
const assert=require('node:assert/strict');
const chrono='faceless_void_chronosphere';
module.exports={
 samples:[
  [35,'9168919860',3227399,3232200,chrono]
 ],
 check({key,id,at,b,start}){
  if(key===chrono){
   const [z]=b.regions,[c]=b.casts;
   const area=ms=>at(ms/1000).areas.find(a=>a.key===key);
   assert.deepEqual([z[0],z[14],c[0],z[1]],[3227400,3227400,3227500,3232200]);
   assert.equal(area(c[0]-1),undefined);
   assert.equal(area(c[0]).radius,500);
   assert.equal(area(z[1]),undefined);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 },
 inspect({id,k,d,model,checkDelayedAreas}){
   if(id==='9168919860'&&k===chrono){
    const rows=checkDelayedAreas(d,model);
    assert.equal(rows.length,52);
    assert.equal(rows.filter(r=>r[10]===99).length,4);
    assert.equal(rows.filter(r=>r[10]===100).length,48);
   }
 }
};
