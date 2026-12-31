'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({run,slot}){
  const voidId=slot('faceless_void');
  const states=run('statuses');
  assert.ok(states[voidId].some(o=>o.from===1851.8&&o.skill==='item_diffusal_blade'));
 }
};
