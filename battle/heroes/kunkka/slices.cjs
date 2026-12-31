'use strict';
const assert=require('node:assert/strict');
const ship='kunkka_ghostship';
module.exports={
 samples:[
  [16,'9167099957',1327600,1334000,ship]
 ],
 check({key,id,index,at,b,start}){
  if(key===ship){
   index.p.overrides['skill:'+key]=true;
   const balls=b.flights.filter(f=>f[16]===1200);
   assert.equal(balls.length,60);
   const handles=new Set(balls.map(f=>f[9]));
   const active=ms=>at(ms/1000).flights.filter(f=>handles.has(f.handle));
   assert.equal(active(1328532).length,0);
   assert.equal(active(1328533).length,0);
   const fleet=t=>at(t).flights.filter(f=>f.key===ship);
   assert.equal(fleet(1328.533).length,1);
   assert.equal(fleet(1330.4).length,2);
   assert.equal(fleet(1330.8).length,1);
   assert.equal(fleet(1333.267).length,0);
   assert.equal(active(Math.max(...balls.map(f=>f[1]))).length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 },
 width({fixture,load,auditMap}){
  const hero='kunkka',key='kunkka_tidal_wave',width=825,field='width';
  const d=fixture([hero,'axe'],[key]),b=d.battle;
  b.casts.push([1000,0,0,-1,15,501,600,0,30,2,0,5,0,12000,13000,0,0,0,0,1000]);
  const [speed,range]=[700,1800];
  b.flights.push([1000,2000,0,0,-1,2,0,501,0,91,12000,13000,speed,0,0,0,range,0,width,width,2,0]);
  const model=load(d),at=model.index.at;
  assert.equal(model.at(1.5).flights[0][field],width);
  const rows=auditMap(d,model,'synthetic',[]);
  assert.equal(rows.get(key).counts[14],1);
  // A dedicated wave or disc must still fail the audit if its size changes.
  model.index.at=(...args)=>{
   const scene=at(...args);
   for(const leg of scene.flights)if(leg.key===key)leg[field]--;
   return scene;
  };
  assert.throws(()=>auditMap(d,model,'synthetic',[]),/wave width/);
 }
};
