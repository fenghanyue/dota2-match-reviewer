'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,more,open,observations,linked,atPacket}){
 {
  const k='huskar_life_break';
  for(const r of linked.filter(r=>r.内部名===k)){
   const id=r.比赛,tag=id+'/'+k;
  assert.ok(+r.施放>=+r.同帧自身状态&&+r.施放>=+r.其中偷取,tag);
  assert.ok(+r.施放专项符合<=+r.施放 - +r.缺连线施放&&+r.缺连线施放<=+r.施放,tag);
  assert.equal(+r.连线段,+r.英雄目标 + +r.兵野目标 + +r.其他目标,tag);
  assert.equal(+r.连线段,+r.画面可查段 + +r.端点不可见,tag);
  assert.ok(+r.移动消息<=+r.连线段&&+r.其中兵野<=+r.移动消息,tag);
  assert.ok(+r.多段施放<=+r.施放&&+r.换目标<=+r.连线段&&+r.旧状态晚移除<=+r.连线段,tag);
  assert.ok(+r.取样时刻>=+r.连线段&&+r.取样时刻<=3*+r.连线段,tag);
  assert.ok(+r.牺牲减速<=+r.连线段&&+r.连线段===+r.移动消息,tag);
  const gaps=open.filter(g=>g.比赛===id&&g.内部名===k);
  assert.equal(+r.缺连线施放,gaps.filter(g=>g.原因==='缺少持续连线').length,tag);
  assert.equal(+r.端点不可见,gaps.filter(g=>g.原因==='连线取样时端点不可见').length,tag);
  }
  for(const [group,members]of [['main',manifest],['units',more]]){
   const rows=linked.filter(x=>x.内部名===k&&members.has(x.比赛));
   const r=observations.find(x=>x.内部名===k&&x.样本===group);
   assert.equal(sum(rows,'施放'),+r.全部实例,k+' '+group);
   assert.equal(sum(rows,'施放专项符合'),+r.专项符合,k+' '+group);
  }
 }

 assert.equal(atPacket('9169051896',77576,'huskar_life_break').补充数据,'npc_dota_unit_undying_zombie_torso');
}
module.exports={check,
 effects:["huskar_life_break"],
 connections:["huskar_life_break"]
};
