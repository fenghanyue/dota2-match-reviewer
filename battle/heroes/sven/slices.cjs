'use strict';
const assert=require('node:assert/strict');
const bolt='sven_storm_bolt';
module.exports={
 samples:[
  [4,'9167599923',129250,131700,bolt],
  [37,'9166909862',1826700,1827100,bolt],
  [38,'9166909862',1996200,1997100,bolt],
  [39,'9166909862',2024000,2024500,bolt],
  [40,'9166909862',2791700,2792100,bolt]
 ],
 check({key,id,index,at,b,start}){
  if(key===bolt&&id==='9166909862'){
   const [c]=b.casts,[f]=b.flights;
   assert.equal(b.casts.length,1);
   assert.equal(b.flights.length,1);
   assert.deepEqual([c[3],c[16],c[11]],[-1,3,6]);
   assert.deepEqual([f[5],f[7],f[16]],[1,c[5],c[6]]);
   assert.ok(Math.abs(f[0]-c[0])<=70);
   const ms=Math.max(c[0],f[0])+1;
   index.p.overrides['skill:'+key]=true;
   const scene=at(ms/1000);
   assert.equal(scene.casts.length,1);
   assert.equal(scene.flights.length,1);
   assert.equal(scene.flights[0].handle,f[9]);
   assert.equal(scene.flights[0].target,f[4]);
   if(start===2024000){
    assert.equal(f[8],c[7]);
    assert.deepEqual([...scene.casts[0].aim],c.slice(17,19));
   }else{
    assert.notEqual(f[8],c[7]);
    assert.equal(scene.casts[0].aim,null);
    assert.ok(at((f[1]+1)/1000).casts.every(s=>!s.aim));
   }
   for(const side of ['rad','dire']){
    const team=at(ms/1000,side);
    assert.ok(team.casts.every(s=>!s.aim));
    assert.equal(team.flights.length,0);
   }
  }else if(key===bolt){
   assert.equal(b.flights.length,1);
   assert.equal(at(130.466).badges.size,0);
   assert.equal(at(130.467).badges.size,2);
   assert.equal(at(131.5).badges.size,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
