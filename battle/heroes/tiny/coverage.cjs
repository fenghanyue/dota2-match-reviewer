'use strict';
const assert=require('node:assert/strict');
function check({sum,independent,radius,previous,later,pairedHeroes,individual,aims}){
 const prev=previous.find(x=>x.内部名==='tiny_avalanche');
  const cur=later[prev.分组].get(prev.内部名);
   assert.ok(+cur.有粒子尺寸实例>+prev.有粒子尺寸实例);
   assert.ok(+cur.专项符合>+prev.专项符合);

 const k='tiny_avalanche';
  const r=pairedHeroes.get(k);
  assert.ok(+r.已配对>0&&+r.有粒子尺寸实例>0&&+r.专项符合>0,k+' independent radius check');

 {
  const k='tiny_avalanche',field='尺寸',count=33;
  const rows=individual.filter(r=>r.内部名===k&&r.字段===field);
  assert.equal(sum(rows,'停用'),0,k+' '+field);
  assert.equal(sum(rows,'启用'),count,k+' '+field);
 }

 {
  const rows=aims.filter(r=>r.内部名==='tiny_toss_tree');
  assert.equal(rows.length,17);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }
}
module.exports={check};
