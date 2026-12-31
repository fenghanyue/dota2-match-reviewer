'use strict';
const assert=require('node:assert/strict');
function check({report,sum,matches,ids,fields,independent,forms,heroes,entries,timing,map,upgrades}){
 for(const row of timing){
  assert.equal(+row.实体记录,+row.起点双向唯一 + +row.起点有歧义 + +row.实体起点无配对,row.状态);
  assert.ok(+row.起点双向唯一<=+row.日志时段&&+row.双边移除<=+row.有日志移除&&+row.双边移除<=+row.有实体移除);
  assert.ok(+row.起点差最大毫秒<=70&&+row.双边移除<=+row.起点双向唯一&&+row.移除差超过70毫秒<=+row.双边移除,row.状态);
 }
 for(const group of ['开发','盲测','复核','半径复测'])assert.ok(timing.some(x=>x.分组===group&&+x.双边移除>0));
 const targetKinds=['仅日志目标','日志与指令同名','仅弹道目标'];
 const mappedTargets=r=>targetKinds.reduce((n,k)=>n+Number(r[k]),0);
 for(const r of map){
  for(const k of [...targetKinds,'弹道目标冲突','首发可比','首发与候选不同','已隐去存疑指向'])
   assert.match(r[k],/^\d+$/,r.内部名+' '+k);
  assert.ok(mappedTargets(r)+Number(r.弹道目标冲突)<=Number(r.施放));
  assert.ok(+r.首发可比<=+r.仅日志目标 + +r.日志与指令同名);
  assert.ok(+r.首发与候选不同<=+r.首发可比&&+r.已隐去存疑指向<=+r.首发与候选不同);
 }
 assert.equal(map.reduce((n,r)=>n+mappedTargets(r),0),sum(fields,'目标句柄'));
 const pairs=[['施放','图标候选'],['区域','按时可查区域'],['有时长飞行','按时可查飞行'],['位移','可查位移'],
  ['引导','可查引导'],['位置反馈','可查位置反馈'],['专项目标','专项符合']];
 for(const r of map){
  assert.ok(ids.has(r.比赛)&&r.分组===ids.get(r.比赛).分组&&entries.has(r.内部名));
  for(const [a,b] of pairs)assert.ok(+r[a]>=+r[b]&&+r[b]>=0,r.内部名+' '+b);
 }
 assert.equal(sum(map,'施放'),sum(fields,'全部实例'));
 assert.equal(sum(map,'图标候选'),sum(fields,'可显示施放'));
 assert.equal(sum(map,'有时长飞行')+sum(map,'零时长飞行'),sum(fields,'总段'));
 assert.equal(sum(map,'专项符合'),sum(fields,'专项符合'));
 assert.equal(upgrades.size,ids.size);
 const castCount=new Map();
 for(const x of map)castCount.set(x.比赛,(castCount.get(x.比赛)||0)+Number(x.施放));
 for(const [id,r] of upgrades){
  const count=+r.主英雄施放;
  assert.equal(count + +r.其他主体,castCount.get(id),id+' cast upgrades');
  assert.equal(+r.其他主体,+ids.get(id).非选中主体,id+' other units');
  assert.equal(count,+r.与当时相符 + +r.祈求者待选 + +r.其他差异 + +r.当时未知,id+' upgrade checks');
  for(const key of ['神杖标记','魔晶标记','与终场不同'])assert.ok(+r[key]>=0&&+r[key]<=count);
  assert.ok(+r.双标记>=0&&+r.双标记<=Math.min(+r.神杖标记,+r.魔晶标记));
  assert.ok(+r.神杖标记 + +r.魔晶标记 - r.双标记<=count);
  assert.equal(+r.其他差异,0,id+' upgrade conflict');
  assert.equal(+r.当时未知,0,id+' missing upgrade');
 }
 assert.ok(+upgrades.get('9165034472').与终场不同>0);
 // Keep the original discrepancies. Each must have an independent replay
 // check at its first position, both sides of the cast boundary and its end.
 const early=report('area-times'),byArea=new Set(),gaps=new Map();
 for(const r of map)if(r.区域!==r.按时可查区域)gaps.set(r.比赛+'/'+r.内部名,+r.区域 - +r.按时可查区域);
 for(const r of early){
  const id=r.比赛+'/'+r.区域号,key=r.比赛+'/'+r.内部名;
  assert.ok(!byArea.has(id)&&gaps.get(key)>0,id+' unexpected region');
  byArea.add(id);
  gaps.set(key,gaps.get(key)-1);
  assert.equal(+r.首次可定位,Math.max(+r.区域开始,+r.位置观测),id);
  assert.equal(+r.相差毫秒,+r.施放毫秒 - +r.首次可定位,id);
  assert.ok(+r.相差毫秒>0&&+r.结束毫秒>+r.施放毫秒,id);
  assert.deepEqual([r.定位时可见,r.施放前一毫秒可见,r.施放时可见,r.结束时可见],['0','0','1','0'],id);
 }
 for(const [key,n] of gaps)assert.equal(n,0,key+' unexplained difference at first observed position');
 const summons=report('summons');
 assert.equal(sum(summons,'实体时段'),sum(fields,'召唤物'));
 for(const r of summons){
  assert.ok(ids.has(r.比赛)&&r.分组===ids.get(r.比赛).分组&&entries.has(r.内部名));
  assert.ok(r.实际单位&&+r.不同句柄>0&&+r.不同施放>0&&+r.累计毫秒>0);
  for(const k of ['不同句柄','不同施放','位置变化时段','终局截断'])assert.ok(+r[k]<=+r.实体时段);
 }
 const proof=report('evidence');
 assert.ok(proof.length>80);
 for(const r of proof){
  assert.ok(ids.has(r.比赛)&&entries.has(r.内部名));
  assert.equal(r.实测,r.期望,r.内部名+' '+r.验证项);
 }
 for(const r of [...report('rules'),...report('oneoff')]){
  assert.ok(ids.has(r.比赛)&&entries.has(r.内部名));
  assert.equal(+r.启用 - +r.停用,+r.差额);
  assert.notEqual(r.字段,'施放');
 }
 console.log('PASS',ids.size,'matches,',heroes.size,'heroes,',entries.size,'other entries,',forms.length,'forms,',proof.length,'field checks');
}
module.exports={check};
