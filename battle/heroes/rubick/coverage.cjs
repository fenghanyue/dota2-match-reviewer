'use strict';
const assert=require('node:assert/strict');
function check({map,supplement}){
 const strokes=supplement('strikes'),strokeKey='monkey_king_boundless_strike';
 const strokeIndex=new Map(strokes.map(r=>[r.比赛+'/'+r.到达帧+'/'+r.施法者,r]));
 const curiosity=supplement('curiosity'),rubickCasts=new Set();
 for(const r of curiosity){
  const key=r.比赛+'/'+r.到达帧+'/rubick';
  assert.ok(!rubickCasts.has(key)&&+r.天赋学习帧<+r.到达帧&&+r.等级取样提前帧>=0,key);
  rubickCasts.add(key);
  const bonus=+r.永久层 + +r.等级 + +r.临时层;
  assert.equal(+r.原倍率计算,+r.装备加成 + +r.基础值+2*bonus,key);
  assert.equal(+r.天赋计算,+r.原倍率计算+bonus,key);
  assert.equal(r.天赋计算,r.特效值,key);
  assert.equal(r.显示值,r.特效值,key);
  if(r.内部名===strokeKey)assert.equal(strokeIndex.get(key)?.显示半宽,r.显示值,key);
 }
 assert.equal(curiosity.length,15);
 for(const [k,n] of [[strokeKey,5],['undying_decay',6],['item_meteor_hammer',4]])
  assert.equal(curiosity.filter(r=>r.内部名===k).length,n,k);
 const changedStacks=curiosity.find(r=>r.比赛==='9167659854'&&r.到达帧==='98224');
 assert.deepEqual([+changedStacks.临时层,+changedStacks.区域出现时临时层,+changedStacks.显示值],[8,10,547]);
 console.log('PASS',strokes.length,'staff impacts and',curiosity.length,'area bonuses after the Curiosity talent');
}
module.exports={check};
