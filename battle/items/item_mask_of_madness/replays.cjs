'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,slot,by}){
  const voidId=slot('faceless_void');
  {
   const k='item_mask_of_madness',when=1847.867;
   assert.equal(by(at(when-.001).casts,k).length,0,k+' appeared early');
   assert.equal(by(at(when).casts,k).length,1,k);
  }
  const scene=at(1848.565);
  assert.ok(scene.casts.some(c=>c.key==='item_mask_of_madness'));
  assert.ok(!(scene.badges.get(voidId)||[]).some(m=>m.skill==='item_mask_of_madness'));
 }
};
