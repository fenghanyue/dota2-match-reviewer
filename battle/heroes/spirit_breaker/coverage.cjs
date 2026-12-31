'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,more,games,shots,open,observations,linked,atPacket}){
 for(const id of games.keys()){
  const launch=shots.get(id);
  const stopped=open.filter(g=>g.比赛===id&&g.内部名==='spirit_breaker_charge_of_darkness'&&
    g.原因==='缺少持续连线'&&g.补充数据.startsWith('冲刺在起点结束'));
  assert.equal(+launch.原地结束的冲刺,stopped.length,id);
 }

 {
  const k='spirit_breaker_charge_of_darkness';
  for(const r of linked.filter(r=>r.内部名===k)){
   const id=r.比赛,tag=id+'/'+k;
  assert.ok(+r.施放>=+r.同帧自身状态&&+r.施放>=+r.其中偷取,tag);
  assert.ok(+r.施放专项符合<=+r.施放 - +r.缺连线施放&&+r.缺连线施放<=+r.施放,tag);
  assert.equal(+r.连线段,+r.英雄目标 + +r.兵野目标 + +r.其他目标,tag);
  assert.equal(+r.连线段,+r.画面可查段 + +r.端点不可见,tag);
  assert.ok(+r.移动消息<=+r.连线段&&+r.其中兵野<=+r.移动消息,tag);
  assert.ok(+r.多段施放<=+r.施放&&+r.换目标<=+r.连线段&&+r.旧状态晚移除<=+r.连线段,tag);
  assert.ok(+r.取样时刻>=+r.连线段&&+r.取样时刻<=3*+r.连线段,tag);
  assert.equal(+r.牺牲减速,0,tag);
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

 assert.equal(sum([...shots.values()],'原地结束的冲刺'),1);
 assert.equal(shots.get('9168349947').原地结束的冲刺,'1');
 assert.ok(open.some(g=>g.比赛==='9168349947'&&g.到达帧==='34276'&&g.实体与物品==='3737181'&&
     g.补充数据.includes('67 毫秒，移动消息 1073749246')));
 assert.ok(linked.some(r=>r.内部名==='spirit_breaker_charge_of_darkness'&&+r.旧状态晚移除>0));

 for(const [tick,range] of [[95134,133],[119126,79]]){
  const r=atPacket('9165424925',tick,'spirit_breaker_charge_of_darkness');
  assert.match(r.补充数据,/同一毫秒对该目标有巨力重击/);
  assert.ok(r.补充数据.endsWith('约 '+range));
 }
 assert.equal(open.filter(r=>r.比赛==='9165539324'&&r.内部名==='spirit_breaker_charge_of_darkness'&&
  r.补充数据.includes('同帧目标的林肯法球触发自身抵挡')).length,6);
}
module.exports={check,
 effects:["spirit_breaker_charge_of_darkness"],
 connections:["spirit_breaker_charge_of_darkness"]
};
