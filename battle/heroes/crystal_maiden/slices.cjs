'use strict';
const assert=require('node:assert/strict');
const nova='crystal_maiden_crystal_nova';
module.exports={
 samples:[
  [51,'9165841397',569132,569409,nova],
  [52,'9165841397',1677832,1678143,nova]
 ],
 check({key,id,model,index,at,b,start,end}){
  if(key===nova){
   const [c]=b.casts,[z]=b.regions;
   const expected=425;
   assert.equal(b.casts.length,1);
   assert.equal(b.regions.length,1);
   assert.equal(z[0],end-276);
   assert.equal(z[9]&(2048|4|2),2048|4|2);
   assert.ok(z[0]>=c[0]&&z[24]>=0&&z[24]<1000);
   assert.equal(z[6],expected);
   assert.equal(z[21],expected);
   assert.ok(Math.abs(z[20]-expected)<.05);
   const api=model.run('BattleIndex');
   api.select(index.p,'skill','all');
   const impact=(ms,side='all')=>at(ms/1000,side).areas.find(a=>a.key===key&&a.impact);
   assert.equal(impact(z[0]-1),undefined);
   assert.equal(impact(z[0])?.radius,expected);
   assert.equal(impact(z[0]+274)?.radius,expected);
   assert.equal(impact(z[0]+275),undefined);
   assert.equal(impact(z[0],'rad')?.radius,expected);
   assert.equal(impact(z[0],'dire'),undefined);
   index.p.layers.areas=false;
   assert.equal(impact(z[0]),undefined);
   index.p.layers.areas=true;
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
