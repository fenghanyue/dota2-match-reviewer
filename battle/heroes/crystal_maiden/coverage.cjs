'use strict';
const assert=require('node:assert/strict');
function check({sum,independent,radius,previous,later,pairedHeroes,individual}){
 const prev=previous.find(x=>x.内部名==='crystal_maiden_crystal_nova');
  const cur=later[prev.分组].get(prev.内部名);
   assert.ok(+cur.有粒子尺寸实例>+prev.有粒子尺寸实例);
   assert.ok(+cur.专项符合>+prev.专项符合);

 const k='crystal_maiden_crystal_nova';
  const r=pairedHeroes.get(k);
  assert.ok(+r.已配对>0&&+r.有粒子尺寸实例>0&&+r.专项符合>0,k+' independent radius check');

 {
  const k='crystal_maiden_crystal_nova',field='尺寸',count=29;
  const rows=individual.filter(r=>r.内部名===k&&r.字段===field);
  assert.equal(sum(rows,'停用'),0,k+' '+field);
  assert.equal(sum(rows,'启用'),count,k+' '+field);
 }
}
module.exports={check};
