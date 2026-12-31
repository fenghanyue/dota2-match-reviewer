'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,by}){
  {
   const k='shadow_demon_shadow_poison',when=1848.267;
   assert.equal(by(at(when-.001).casts,k).length,0,k+' appeared early');
   assert.equal(by(at(when).casts,k).length,1,k);
  }
  const scene=at(1848.565);
  assert.equal(by(scene.flights,'shadow_demon_shadow_poison').length,1);
 }
};
