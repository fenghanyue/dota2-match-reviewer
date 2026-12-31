'use strict';
const assert=require('node:assert/strict');
function check({mixed,orderCounts}){
 for(const [k,upgrade,expected] of [
  ['earthshaker_enchant_totem',0,[2430,0,0,2428,2,0,0,0]],
  ['earthshaker_enchant_totem',1,[1085,602,483,0,0,1085,482,482]],
 ]){
  assert.deepEqual(orderCounts(mixed.filter(r=>r.内部名===k&&+r.神杖===upgrade)),expected,k);
 }
}
module.exports={check};
