'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({b,ref}){
  {
   const k='item_meteor_hammer',n=8;
   assert.equal(b.channels.filter(r=>ref(r)===k).length,n,k);
  }
  assert.equal(b.regions.filter(z=>ref(z)==='item_meteor_hammer').length,8);
 }
};
