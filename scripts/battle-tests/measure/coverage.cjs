'use strict';
const {signatures}=require('../../battle-mechanics.cjs');
const {legacy,rulesFor}=require('./sessions.cjs');
const status=['已验证','部分还原','缺样本','证据不足','无需独立地图表现'];
function assessment(row,meta){
 const {stats:s,k,type,roles}=row;
 if(type==='天赋')return [4,'学习改变技能参数，按当时等级与天赋核对所属技能'];
 if(k.startsWith('item_recipe_'))return [4,'配方只参与合成'];
 if(!s.instances&&!s.independent&&!s.hits&&!s.intervals&&!s.legs&&!s.unknownActor){
  const stats=roles.find(t=>t.startsWith('属性换算·'));
  if(stats)return [4,stats.slice(5)+'，随所属行为计算'];
  if(roles.includes('纯属性'))return [4,'版本定义仅修正持有者属性或参数'];
 }
 if(legacy.slots.includes(k)&&!s.instances&&!s.hits&&!s.intervals)return [4,'属性升级或界面占位'];
 if(s.miss||s.extra)return [1,'核对未配对主体、重复与多体，见 unmatched.tsv'];
 const owner=rulesFor(k);
 const decision=owner?.assessment?.(s);
 if(decision)return decision;
 if(!owner?.ownCoverage&&Object.hasOwn(signatures,k)&&s.paired>0&&s.instances===s.locatedCasts&&
    s.instances===s.mechanismTests&&s.instances===s.mechanismMatched&&!s.unknownActor&&!s.badRadius&&
    !s.badCenter&&!s.unboundFlights&&!s.clipped&&!s.clippedFlights)
  return [0,'已观察到的施放逐次核对'+signatures[k]+'，变体另见 forms.tsv'];
 if(s.instances||s.independent||s.intervals||s.hits||s.legs){
  const follow=[];
  if(s.mechanismTests&&s.mechanismTests!==(s.mechanismMatched||0))follow.push('专项差异见 map.tsv');
  if(s.clipped||s.clippedFlights)follow.push('终局仍在场');
  if(s.instances&&s.locatedCasts!==s.instances)follow.push('施放位置');
  if(s.unboundFlights)follow.push('分段归属');
  if(s.unknownActor)follow.push('阵容外来源');
  owner?.drift?.(s,follow);
  if(s.areas&&!s.radius&&!s.entities)follow.push('范围证据');
  if(s.badRadius)follow.push('半径修正');
  if(s.states>s.removed||s.states&&!s.removed)follow.push('独立移除');
  if(s.otherUnit)follow.push('子单位或复制来源');
  const detail=owner?.follow?.(s);
  if(detail)follow.push(detail);
  else if(!s.instances)follow.push('被动或异名触发');
  return [1,follow.length?follow.join('、'):'逐形态核对目标、生命周期与可见性'];
 }
 if(s.innateSpans)return [1,'隐藏先天技能的本人状态与计数，具体触发后果另核'];
 if(row.games.size)return [3,'仅出现名称、装备、学习或未绑定日志'];
 if(!meta[k]&&!row.owners.size&&!row.origins.has('19局'))return [3,'仅目录收录，核查版本、别名与可用性'];
 return [2,'需要对应行为实录'];
}
const columns=[
 ['logs','阵容日志'],['paired','已配对'],['miss','未配对日志'],['extra','额外选中主体'],['instances','全部实例'],
 ['locatedCasts','可显示施放'],['mechanismTests','专项目标'],['mechanismMatched','专项符合'],
 ['otherUnit','非选中主体'],['unitOwner','其中已知所属英雄'],['passive','触发'],['abilityEntity','有技能物品句柄'],['targetNames','日志目标名'],['unit','目标句柄'],
 ['point','有区域实例'],['areas','区域数'],['entities','召唤物'],['following','跟随'],['waves','波次'],
 ['radius','有尺寸实例'],['particleSize','有粒子尺寸实例'],['sized','有尺寸区域'],['pairs','中心交叉数'],['badCenter','中心偏差≥1'],
 ['radiusPairs','尺寸对照数'],['badRadius','尺寸不符'],['flight','有弹道实例'],['tracking','有追踪实例'],['linear','有直线实例'],
 ['legs','总段'],['unboundFlights','未归属段'],['dodged','躲避'],['moved','位移实例'],['channeled','引导实例'],
 ['hits','伤害落点'],['heroHits','英雄落点'],['relayHits','非英雄落点'],['boundHits','唯一弹道配对'],['applications','状态添加'],['states','已识别状态'],
 ['affectedPairs','已绑定施放与受影响英雄对'],['controlledPairs','结界黑洞与受控英雄对'],['unknownActor','另有未定位主体'],
 ['launchCP','位移起点粒子'],['otherMoves','非选中主体位移'],['attribute','切换属性'],['clipped','终局截断'],['clippedFlights','弹道终局截断'],
 ['independent','独立开关与触发'],['autoOn','自动开'],['autoOff','自动关'],['strike','普攻转移'],['shuriken','飞镖转移'],['lightning','普攻引雷'],
 ['blocks','自身抵挡'],
 ['instant','瞬时位置'],['orderedPoints','可对照末次点击'],['offsetPoints','与末次点击差≥1'],
 ['orderedMoves','可对照位移'],['offsetMoves','与点击差>100的位移'],
 ['intervals','有效时段'],['removed','有移除'],['purged','驱散'],['damage','伤害日志'],['bought','购买'],['held','持有局数']
];
const labels=['内部名',...columns.map(c=>c[1]),'平均中心差','最大中心差','平均半径差','与末次点击平均距离'];
const metrics=(k,s)=>[k,...columns.map(([key])=>s[key]||0),s.pairs?(s.distance/s.pairs/1000).toFixed(4):'',
 s.pairs&&s.worst!==undefined?(s.worst/1000).toFixed(3):'',s.radiusPairs?(s.difference/s.radiusPairs).toFixed(4):'',
 s.orderedPoints?(s.clickDistance/s.orderedPoints/1000).toFixed(4):''];
const addReason=(s,t,n)=>n?s.push(t+'×'+n):null;
function observed(s){
 const facts=[];
 addReason(facts,'先天计数时段',s.innateSpans);
 for(const [k,t] of [['paired','施放'],['autoOn','自动开'],['autoOff','自动关'],['strike','普攻转移'],['shuriken','飞镖转移'],['lightning','普攻引雷'],['blocks','自身抵挡'],['locatedCasts','可显示'],['mechanismMatched','专项'],['unitOwner','所属英雄'],['passive','触发'],['unit','目标'],['point','区域'],['particleSize','粒子尺寸'],
   ['flight','飞行'],['channeled','引导'],['moved','位移'],['attribute','属性'],['controlledPairs','受控配对'],['hits','命中点'],['intervals','状态'],['removed','移除'],['learned','学习']])
  addReason(facts,t,s[k]);
 return facts.join(' ');
}
module.exports={assessment,status,metrics,labels,observed};
