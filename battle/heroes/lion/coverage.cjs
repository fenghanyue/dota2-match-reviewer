'use strict';
const assert=require('node:assert/strict');
function check({sum,map,aims,delayed,previousAim}){
 {
  const rows=aims.filter(r=>r.内部名==='lion_impale');
  assert.equal(rows.length,36);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
   const tag=r.比赛+'/'+r.内部名;
   assert.equal(+r.施放,+r.单道尖刺 + +r.三道尖刺,tag);
   assert.equal(+r.三道尖刺,+r.三道几何符合,tag);
   assert.ok(+r.三道尖刺>=+r.其中点地 + +r.其中单位,tag);
   if(+r.三道尖刺)assert.ok(+r.相邻角最大偏差度<.01,tag);
  }
 }

 {
  const k='lion_impale',expected=[1778,555,1223,0];
  const rows=previousAim(k);
  assert.deepEqual(['施放','点地候选','单位候选','其他或缺指令'].map(col=>sum(rows,col)),expected,k);
 }
 assert.deepEqual(['三道尖刺','其中点地','其中单位'].map(col=>sum(previousAim('lion_impale'),col)),[102,35,67]);
 const allSpikes=aims.filter(r=>r.内部名==='lion_impale');
 assert.deepEqual(['施放','点地候选','单位候选','其他或缺指令','点地另有目标日志','三道尖刺','其中点地','其中单位']
  .map(key=>sum(allSpikes,key)),[2061,635,1426,0,5,132,39,93]);

 for(const [id,tick,age,command,unit] of [
  ['9166799984',30032,108,6,4802009],['9166799984',33090,106,6,8405336]
 ]){
  const r=delayed.find(x=>x.比赛===id&&+x.到达帧===tick&&x.内部名==='lion_impale');
  assert.deepEqual([+r.相隔帧,+r.指令类型,r.单位目标==='—'?0:+r.单位目标],[age,command,unit],id);
 }
}
module.exports={check};
