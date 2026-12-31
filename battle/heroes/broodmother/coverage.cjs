'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,individual,more,objects,observations}){
 {
  const k='broodmother_sticky_snare',field='矢量',count=7;
  const rows=individual.filter(r=>r.内部名===k&&r.字段===field);
  assert.equal(sum(rows,'停用'),0,k+' '+field);
  assert.equal(sum(rows,'启用'),count,k+' '+field);
 }

 {
  const k='broodmother_sticky_snare',field='预警',count=7;
  const rows=individual.filter(r=>r.内部名===k&&r.字段===field);
  assert.equal(sum(rows,'停用'),0,k+' '+field);
  assert.equal(sum(rows,'启用'),count,k+' '+field);
 }

 {
  const k='broodmother_spin_web';
  for(const row of observations.filter(r=>r.内部名===k)){
   const cohort=row.样本,members=cohort==='units'?more:manifest;
   if(cohort==='v0.7.0')continue;
   const rows=objects.filter(x=>members.has(x.比赛)&&x.内部名===k);
   for(const [from,to] of [['施放','全部实例'],['现专项符合','专项符合'],['现区域','区域数']])
    assert.equal(sum(rows,from),+row[to],cohort+' '+k+' '+from);
  }
 }
}
module.exports={check,
 effects:["broodmother_spin_web"]
};
