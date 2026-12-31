'use strict';
const assert=require('node:assert/strict');
const immune='item_black_king_bar';
module.exports={
 samples:[
  [17,'9169499873',3865200,3873200,immune]
 ],
 check({key,id,index,at,b,start}){
  if(key===immune){
   const c=b.casts[0],z=b.regions.find(z=>z[9]&32768);
   const mod='modifier_black_king_bar_immune';
   assert.equal(c[2],-1);assert.equal(c[24],c[22]);assert.equal(z[3],c[5]);
   assert.equal(b.names[z[25]],mod);
   index.p.overrides['state:'+mod]=true;
   const ms=z[0]+1800,s=at(ms/1000);
   assert.ok(!s.badges.get(c[24])?.some(a=>a.key===mod));
   assert.ok(s.areas.some(a=>a.replica===mod&&a.owner===c[5]));
   assert.ok(!at(z[1]/1000).areas.some(a=>a.replica===mod));
   for(const side of ['rad','dire'])assert.ok(!at(ms/1000,side).areas.some(a=>a.replica));
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
