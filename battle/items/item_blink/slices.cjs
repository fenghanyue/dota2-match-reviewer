'use strict';
const assert=require('node:assert/strict');
const jump='item_blink';
module.exports={
 samples:[
  [8,'9167099869',1593500,1595300,jump],
  [53,'9166189874',3085700,3086300,jump]
 ],
 check({key,id,d,at,b,start}){
  if(key===jump&&id==='9166189874'){
   // Identical pre- and post-blink coordinates. Keep the successful
   // item use without drawing its cursor position as a movement.
   const [cast]=b.casts;
   assert.equal(b.casts.length,1);
   assert.equal(d.heroNames[cast[2]],'sand_king');
   assert.equal(cast[0],3085800);
   assert.deepEqual(cast.slice(13,15),[11925,18221]);
   assert.equal(b.moves.length,0);
   assert.equal(at(3085.799).casts.length,0);
   assert.ok(at(3085.8).casts.some(x=>x.key===jump&&x.actor===cast[2]&&x.item));
   for(const t of [3085.8,3085.867,3086.3])assert.equal(at(t).moves.length,0);
  }else if(key===jump){
   const [cast]=b.casts,[move]=b.moves;
   assert.equal(d.heroNames[cast[24]],'meepo');
   assert.equal(cast[2],-1);
   assert.equal(move[3],-1);
   assert.equal(move[10],2);
   assert.deepEqual(move.slice(4,8),[22833,22254,22422,21127]);
   const [visible]=at(1593.667).moves;
   assert.equal(visible.actor,-1);
   assert.deepEqual([...visible.origin,...visible.dest],move.slice(4,8));
   for(const view of ['rad','dire'])assert.equal(at(1593.667,view).moves.length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 },
 inspect({id,k,d}){
   if(id==='9166189874'&&k===jump)assert.equal(d.battle.diagnostics.blinkNoMotion,1);
 }
};
