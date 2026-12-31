'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,more,objects,observations,atPacket}){
 {
  const k='snapfire_firesnap_cookie';
  for(const row of observations.filter(r=>r.内部名===k)){
   const cohort=row.样本,members=cohort==='units'?more:manifest;
   if(cohort==='v0.7.0')continue;
   const rows=objects.filter(x=>members.has(x.比赛)&&x.内部名===k);
   for(const [from,to] of [['施放','全部实例'],['现专项符合','专项符合'],['现区域','区域数']])
    assert.equal(sum(rows,from),+row[to],cohort+' '+k+' '+from);
  }
 }

 for(const o of objects.filter(r=>r.内部名==='snapfire_firesnap_cookie')){
  const k=o.内部名;
  assert.ok(+o.其中自身<=+o.英雄饼干&&+o.其中兵野<=+o.阵容外或未知目标,k);
 }

 assert.equal(atPacket('9169987940',63926,'snapfire_firesnap_cookie').原因,'未见起跳，目标在饼干飞行途中阵亡');
}
module.exports={check,
 effects:["snapfire_firesnap_cookie"]
};
