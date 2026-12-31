'use strict';
const assert=require('node:assert/strict');
function check({mixed,orderCounts}){
 for(const [k,upgrade,expected] of [
  ['queenofpain_shadow_strike',0,[380,0,378,0,2,378,377,0]],
  ['queenofpain_shadow_strike',1,[311,311,0,0,0,311,0,0]],
 ]){
  assert.deepEqual(orderCounts(mixed.filter(r=>r.内部名===k&&+r.神杖===upgrade)),expected,k);
 }
}
module.exports={check};
