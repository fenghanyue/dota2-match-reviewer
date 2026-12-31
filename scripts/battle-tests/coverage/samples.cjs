'use strict';
const assert=require('node:assert/strict');
function check({by,manifest,ids,groups,entries,measurements,map,more,all,unitRows,games,shots,equipment,objects,open,revised,observations}){
 // Check the current measurements against the release and the disjoint DEM manifests.
 assert.equal(more.size,14);
 assert.equal([...more.values()].filter(r=>r.group==='units').length,8);
 for(const hero of ['17','30','113'])
  assert.equal([...more.values()].filter(r=>r.group==='projectiles'&&r.filter===hero).length,2);
 assert.equal(all.size,manifest.size+more.size);
 assert.equal(new Set([...all.values()].map(r=>r.sha256)).size,all.size);
 for(const rows of [unitRows,games,equipment,shots])assert.deepEqual(new Set(rows.keys()),new Set(all.keys()));
 for(const [id,source] of all){
  const r=unitRows.get(id),m=games.get(id),i=equipment.get(id),prev=ids.get(id);
  assert.equal(r.分组,source.group,id);
  assert.equal(['units','projectiles'].includes(r.分组),!prev,id);
  assert.match(source.sha256,/^[a-f0-9]{64}$/);
  assert.match(m.紧凑文件SHA256,/^[a-f0-9]{64}$/);
  assert.match(r.构建,/^dota_v705[3-7]$/);
  if(prev){
   assert.equal(r.构建,prev.构建,id);
   assert.equal(m.原字节,prev.字节,id);
   assert.equal(m.原追踪未识别,prev.追踪未识别,id);
   for(const k of ['基础帧','技能日志','物品日志'])assert.equal(m[k],prev[k],id);
   assert.ok(+m.校时帧<=+m.基础帧&&+m.最大校正毫秒>=0,id);
   assert.ok(+m.校时帧>=0&&+m.校时事件>=0,id);
  }else for(const k of ['原字节','原追踪未识别','校时帧','校时事件','最大校正毫秒'])assert.equal(m[k],'',id);
  assert.ok(+m.现字节<=67108864&&+m.现字节>+r.轨迹字节&&+r.轨迹字节>0,id);
  const tracks=['近战','远程','旗兵','攻城车','普通野怪','远古','肉山','魔方'].reduce((n,k)=>n+Number(r[k]),0);
  assert.ok(tracks>0&&tracks<=50000&&+r.轨迹点>=tracks&&+r.轨迹点<=1200000,id);
  assert.ok(+r.取样时刻>=Math.floor(+r.时长秒)-1&&+r.单位核对>=+r.同帧更新&&+r.同帧更新>0,id);
  for(const k of ['缺少','多出','身份差异','血条差异'])assert.equal(r[k],'0',id+' '+k);
  assert.ok(+r.更新帧最大距离<=8&&+r.全样本最大距离>=+r.更新帧最大距离,id);
  assert.equal(+m.技能日志 + +m.物品日志,+m.已配对 + +m.未配对,id);
  assert.ok(+m.视野时刻>0&&+m.公开标记检查>0&&+m.隐藏头像检查>0,id);
  const launch=shots.get(id);
  const matched=+launch.普攻配对 + +launch.技能配对;
  assert.equal(+launch.兵野发射,matched + +launch.移动消息 + +launch.原地结束的冲刺 + +launch.发射未配对,id);
  assert.equal(matched,['估算抵达','躲避','目标消失或超时','对应伤害','终场截断'].reduce((n,k)=>n+Number(launch[k]),0),id);
  assert.equal(matched + +launch.另有曲线,+m.技能目标 + +m.普攻目标 + +m.中途失效,id);
  assert.ok(+launch.最大时间差毫秒<=70&&+launch.最大起点距离<=1,id);
  const pending=open.filter(g=>g.比赛===id);
  const unknown=pending.filter(g=>g.原因==='未配对的兵野发射');
  assert.equal(+launch.发射未配对,unknown.length,id);
  for(const g of unknown){
   assert.ok(+g.到达帧>0&&+g.毫秒>=0&&g.实体与物品,id);
   assert.match(g.补充数据,/^(普攻|技能)\/[^ ]+ 来源=-?\d+ 目标=\d+ 速度=\d+$/);
  }
 }
 for(const r of revised.values())assert.equal(r.原结论,entries.get(r.内部名)?.结论||'',r.内部名);
 assert.equal(observations.length,54);
 for(const k of new Set(observations.map(r=>r.内部名))){
  assert.ok(revised.has(k),k);
  const groups=by(observations.filter(r=>r.内部名===k),'样本');
  assert.deepEqual([...groups.keys()],['v0.7.0','main','units']);
  for(const [col,v] of Object.entries(groups.get('v0.7.0')))
   if(!['样本','名称'].includes(col))assert.equal(v,measurements.get(k)[col],k+' '+col);
 }
 for(const o of objects){
  const id=o.比赛,k=o.内部名;
  assert.ok(all.has(id)&&revised.has(k),id+' '+k);
  assert.equal(+o.施放,+o.全程符合 + +o.空中阵亡 + +o.终场截断 + +o.阵容外或未知目标 + +o.待查,k);
  assert.equal(+o.待查,open.filter(g=>g.比赛===id&&g.内部名===k).length,k);
 }
}
module.exports={check};
