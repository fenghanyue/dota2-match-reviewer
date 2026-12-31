'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,more,objects,observations}){
 {
  const k='undying_tombstone';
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
 effects:["undying_tombstone"]
};
