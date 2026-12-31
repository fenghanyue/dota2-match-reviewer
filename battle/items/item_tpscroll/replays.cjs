'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,b,ref}){
  {
   const k='item_tpscroll',n=93;
   assert.equal(b.channels.filter(r=>ref(r)===k).length,n,k);
  }
  const cancelled=b.channels.find(r=>r[0]===1700833&&ref(r)==='item_tpscroll');
  assert.ok(cancelled[5]&&cancelled[6]&&cancelled[1]-cancelled[0]<cancelled[3]);
  assert.ok(!b.moves.some(r=>r[2]===cancelled[2]));
  assert.ok(at(cancelled[1]/1000).channels.some(c=>c.interrupted&&c.key==='item_tpscroll'));
 }
};
