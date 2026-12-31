'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,map,more,objects,observations,off}){
 {
  const k='elder_titan_ancestral_spirit';
  for(const row of observations.filter(r=>r.内部名===k)){
   const cohort=row.样本,members=cohort==='units'?more:manifest;
   if(cohort==='v0.7.0')continue;
   const rows=objects.filter(x=>members.has(x.比赛)&&x.内部名===k);
   for(const [from,to] of [['施放','全部实例'],['现专项符合','专项符合'],['现区域','区域数']])
    assert.equal(sum(rows,from),+row[to],cohort+' '+k+' '+from);
  }
 }

 const reassigned=off.filter(r=>r.字段.startsWith('物品误挂游魂/'));
 assert.deepEqual(reassigned.map(r=>[r.内部名,r.字段,+r.停用,+r.启用]),
  [['elder_titan_ancestral_spirit','物品误挂游魂/item_ash_legion_shield',1,0]]);
}
module.exports={check,
 effects:["elder_titan_ancestral_spirit"]
};
