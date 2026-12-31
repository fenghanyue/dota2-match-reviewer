'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,b,ref,by}){
  assert.equal(b.moves.filter(m=>ref(m)==='item_blink').length,108);
  {
   const k='item_blink',when=1847.267;
   assert.equal(by(at(when-.001).casts,k).length,0,k+' appeared early');
   assert.equal(by(at(when).casts,k).length,1,k);
  }
  const scene=at(1848.565);
  assert.deepEqual(by(scene.casts,'item_blink').length,1);
  assert.equal(by(scene.moves,'item_blink').length,1);
 }
};
