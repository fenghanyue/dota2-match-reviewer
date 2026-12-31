'use strict';
const assert=require('node:assert/strict');
function begin({b,inc}){
 function action(a,s){
  inc(s,'blocks');
  assert.ok(a[5]===2&&a[6]===-1&&a[8]===0);
  assert.ok(!b.casts.some(c=>c[8]===a[7]&&c[6]===a[4]));
 }
 return {action};
}
function follow(s){if(s.blocks)return '自身抵挡已记录，转移给队友的抵挡另查'}
module.exports={begin,follow};
