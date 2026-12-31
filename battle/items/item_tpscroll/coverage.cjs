'use strict';
const assert=require('node:assert/strict');
function check({report,by,sum,ids,map,games}){
 const scroll=by(report('teleports'),'比赛');
 assert.equal(scroll.size,ids.size);
 const tpByMatch=by(map.filter(r=>r.内部名==='item_tpscroll'),'比赛');
 for(const [id,r] of scroll){
  assert.ok(ids.has(id));
  const check=tpByMatch.get(id);
  for(const [col,k] of [['施放','施放'],['有引导','引导'],['有位移','位移']])
   assert.equal(+r[col],Number(check?.[k]||0),id+' TP '+k);
  for(const [a,b] of [['施放','有引导'],['有引导','唯一状态'],['唯一状态','双边移除'],['双边移除','终点差超过70毫秒'],
   ['唯一状态','起点差超过70毫秒'],['有引导','有标准时长'],['有标准时长','仅按施放算提前'],['有标准时长','核对状态后提前'],
   ['仅按施放算提前','其中有位移'],['有位移','其中有位移'],['有引导','有目的地'],
   ['有目的地','有位移'],['唯一状态','同帧补回'],['同帧补回','补回有位移'],['有位移','补回有位移'],['有位移','提前但有位移'],['核对状态后提前','提前但有位移'],['有位移','落点差大于1']])
   assert.ok(+r[a]>=+r[b]&&+r[b]>=0,id+' TP '+b);
  assert.equal(!!r.首次终场截断施放毫秒,+r.终场仍在引导>0,id+' TP cut at end');
  assert.equal(!!r.首次补回施放毫秒,+r.同帧补回>0,id+' TP packet');
  assert.equal(+r.最大补回时差毫秒>200,+r.同帧补回>0,id+' TP packet delay');
  assert.equal(!!r.首次缺引导毫秒,+r.施放>+r.有引导,id+' missing TP');
  assert.equal(!!r.首次提前结束毫秒,+r.核对状态后提前>0,id+' early TP');
  assert.equal(!!r.首次位移毫秒,+r.有位移>0,id+' completed TP');
 }
 assert.equal(sum([...scroll.values()],'提前但有位移'),0);
 for(const [id,n,moves] of [['9166799960',38,37],['9167449899',10,9],['9167659854',4,4],['9169999992',12,11]]){
  const r=scroll.get(id);
  assert.deepEqual([+r.同帧补回,+r.补回有位移],[n,moves]);
  assert.equal(r.施放,r.有引导,id);
 }
 assert.equal(sum([...scroll.values()],'同帧补回'),64);
 assert.equal(sum([...scroll.values()],'补回有位移'),61);
 assert.equal(sum([...scroll.values()],'终场仍在引导'),4);
 assert.equal(sum([...scroll.values()],'施放')-sum([...scroll.values()],'有引导'),1);
 assert.equal(+scroll.get('9169799983').首次缺引导毫秒,2671500);
 for(const [id,time] of [['9165149911',2575200],['9167815374',2240834],['9168899930',3544367],['9169199981',3006767]]){
  const r=scroll.get(id);
  assert.equal(+r.终场仍在引导,1);
  assert.equal(+r.首次终场截断施放毫秒,time);
  assert.equal(r.有引导,r.施放);
  assert.ok(+r.有引导>+r.双边移除);
 }
 assert.equal(+scroll.get('9168919860').其中有位移,4);
 assert.equal(+scroll.get('9166749868').其中有位移,14);
 const demo=scroll.get('9165034472');
 assert.deepEqual([demo.施放,demo.有引导,demo.首次提前结束毫秒,demo.有位移],['93','93','1700833','87']);

 for(const [id,m] of games){
  assert.ok(+m.有引导<=+m.回城使用,id);
 }
}
module.exports={check};
