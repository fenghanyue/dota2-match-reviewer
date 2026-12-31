'use strict';
const assert=require('node:assert/strict');
module.exports={
 width({fixture,load,auditMap}){
  const hero='keeper_of_the_light',key='keeper_of_the_light_illuminate',width=400,field='width';
  const d=fixture([hero,'axe'],[key]),b=d.battle;
  b.casts.push([1000,0,0,-1,15,501,600,0,30,2,0,5,0,12000,13000,0,0,0,0,1000]);
  const [speed,range]=[900,900];
  b.flights.push([1000,2000,0,0,-1,2,0,501,0,91,12000,13000,speed,0,0,0,range,0,width,width,2,0]);
  const model=load(d),at=model.index.at;
  assert.equal(model.at(1.5).flights[0][field],width);
  const rows=auditMap(d,model,'synthetic',[]);
  // A dedicated wave or disc must still fail the audit if its size changes.
  model.index.at=(...args)=>{
   const scene=at(...args);
   for(const leg of scene.flights)if(leg.key===key)leg[field]--;
   return scene;
  };
  assert.throws(()=>auditMap(d,model,'synthetic',[]),/wave width/);
 }
};
