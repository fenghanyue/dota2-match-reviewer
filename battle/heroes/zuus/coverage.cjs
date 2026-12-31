'use strict';
const assert=require('node:assert/strict');
function check({sum,previous,later,individual,aims}){
 const prev=previous.find(x=>x.内部名==='zuus_lightning_hands');
  const cur=later[prev.分组].get(prev.内部名);
   assert.ok(+cur.普攻引雷>0);
   assert.equal(+cur.独立开关与触发,+prev.独立开关与触发 + +cur.普攻引雷);

 {
  const k='zuus_lightning_hands',field='独立触发',count=40;
  const rows=individual.filter(r=>r.内部名===k&&r.字段===field);
  assert.equal(sum(rows,'停用'),0,k+' '+field);
  assert.equal(sum(rows,'启用'),count,k+' '+field);
 }

 {
  const rows=aims.filter(r=>r.内部名==='zuus_lightning_bolt');
  assert.equal(rows.length,18);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }
}
module.exports={check};
