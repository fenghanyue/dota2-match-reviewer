'use strict';
const assert=require('node:assert/strict');
function check({report,sum,manifest,map,supplement,more,all,observations,off,aims,delayed,previousAim,atPacket,dualKeys}){
 {
  const rows=aims.filter(r=>r.内部名==='monkey_king_boundless_strike');
  assert.equal(rows.length,18);
  for(const r of rows){
   assert.equal(r.版本点法,'点地');
  }
 }

 {
  const k='monkey_king_boundless_strike',expected=[917,917,0,0];
  const rows=previousAim(k);
  assert.deepEqual(['施放','点地候选','单位候选','其他或缺指令'].map(col=>sum(rows,col)),expected,k);
 }
 const allStrikes=aims.filter(r=>r.内部名==='monkey_king_boundless_strike');
 assert.deepEqual(['施放','点地候选','单位候选','其他或缺指令'].map(key=>sum(allStrikes,key)),[949,949,0,0]);
 assert.deepEqual(new Set(aims.map(r=>r.内部名)),new Set([...dualKeys,'monkey_king_boundless_strike']));

 for(const [id,tick,age,command,unit] of [
  ['9169499989',50814,102,5,0]
 ]){
  const r=delayed.find(x=>x.比赛===id&&+x.到达帧===tick&&x.内部名==='monkey_king_boundless_strike');
  assert.deepEqual([+r.相隔帧,+r.指令类型,r.单位目标==='—'?0:+r.单位目标],[age,command,unit],id);
 }

 // The DEM gives two endpoints. A click and a hero's facing are separate
 // inputs. Keep off-axis contacts visible in the report, whatever the cause.
 const strokes=supplement('strikes'),strokeKey='monkey_king_boundless_strike';
 const strokeIndex=new Map();
 for(const r of strokes){
  const tag=r.比赛+'/'+r.到达帧+'/'+r.施法者;
  assert.ok(all.has(r.比赛)&&!strokeIndex.has(tag),tag);
  strokeIndex.set(tag,r);
  assert.equal(r.偷取,r.施法者==='rubick'?'1':'0',tag);
  assert.ok(+r.落棍毫秒>=+r.施放毫秒&&+r.指令帧<=+r.到达帧&&+r.点击距离>0,tag);
  assert.ok(Math.abs(+r.实测长度-1100)<.01&&+r.两端最大偏差<.01,tag);
  assert.equal(r.显示半宽,r.特效半宽,tag);
  assert.equal(+r.显示半宽>150,!!+r.偷取,tag);
  assert.ok(+r.中心超出半宽<=+r.接触特效,tag);
  assert.equal(+r.中心超出半宽>0,+r.最多超出>0,tag);
  assert.equal(!!r.之前同向指令帧,!!r.之前偏差度,tag);
  if(r.之前同向指令帧){
   assert.ok(+r.点击方向偏差度>1&&+r.之前偏差度<.01,tag);
   assert.ok(+r.之前同向指令帧<+r.指令帧&&+r.到达帧- +r.之前同向指令帧<=90,tag);
  }
 }
 for(const x of allStrikes)assert.equal(strokes.filter(r=>r.比赛===x.比赛).length,+x.施放,x.比赛);
 assert.equal(strokes.length,sum(allStrikes,'施放'));
 assert.equal(new Set(strokes.map(r=>r.比赛)).size,18);
 assert.deepEqual(['偷取','魔晶','接触特效','中心超出半宽'].map(c=>sum(strokes,c)),[24,81,2679,80]);
 assert.equal(strokes.filter(r=>r.施法者==='morphling').length,9);
 assert.equal(strokes.filter(r=>+r.特效半宽===150).length,925);
 assert.equal(strokes.filter(r=>+r.点击方向偏差度>1).length,132);
 assert.equal(strokes.filter(r=>r.之前同向指令帧).length,131);
 assert.equal(strokes.filter(r=>+r.起点朝向差度>1).length,8);
 const reclick=strokeIndex.get('9169239061/149242/monkey_king');
 assert.deepEqual([+reclick.指令帧,+reclick.之前同向指令帧,+reclick.点击方向偏差度],[149234,149228,126.30041]);
 assert.equal(strokeIndex.get('9168341861/9362/monkey_king').接触特效,'2');
 assert.equal(strokeIndex.get('9169199960/26026/monkey_king').最多超出,'58.671');
 assert.ok(atPacket('9169199960',26026,strokeKey).原因.includes('落棍'));
 for(const row of observations.filter(r=>r.内部名===strokeKey&&r.样本!=='v0.7.0')){
  const members=row.样本==='main'?manifest:more;
  const checked=strokes.filter(r=>members.has(r.比赛)).length;
  for(const f of ['全部实例','专项目标','专项符合','区域数'])assert.equal(+row[f],checked,row.样本+f);
 }
}
module.exports={check,
 effects:["monkey_king_boundless_strike"]
};
