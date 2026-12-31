'use strict';
const assert=require('node:assert/strict');
function check({sum,individual}){
 {
  const k='sniper_shrapnel',field='预警',count=55;
  const rows=individual.filter(r=>r.内部名===k&&r.字段===field);
  assert.equal(sum(rows,'停用'),0,k+' '+field);
  assert.equal(sum(rows,'启用'),count,k+' '+field);
 }
}
module.exports={check};
