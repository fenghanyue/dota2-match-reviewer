'use strict';
const assert=require('node:assert/strict');
function begin({inc}){
 function action(a,s){
  inc(s,a[5]===2?'strike':'shuriken');
  assert.ok(a[6]>=0&&a[8]>0&&a[2]!==a[6]);
 }
 return {action};
}

module.exports={begin};
