'use strict';
const assert=require('node:assert/strict');
const orb='puck_illusory_orb';
module.exports={
 samples:[
  [15,'9167599923',25400,30800,orb]
 ],
 check({key,id,index,at,b,start}){
  if(key===orb){
   index.p.overrides['skill:'+key]=true;
   const [f]=b.flights,head=t=>at(t).flights[0].head;
   assert.equal(f[15],6);assert.equal(f[17],2);
   assert.equal(at(25.499).flights.length,0);
   assert.equal(at(30.667).flights.length,0);
   assert.ok(head(26)[0]>head(25.5)[0]);
   assert.ok(head(30.55)[0]<head(30.2)[0]);
   assert.deepEqual([...head(25.533)],[15490,15857]);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
