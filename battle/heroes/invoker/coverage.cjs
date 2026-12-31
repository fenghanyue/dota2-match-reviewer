'use strict';
const assert=require('node:assert/strict');
function check({path,dir,read,by,sum,manifest,measurements,map,upgrades,unitRows}){
 for(const [id,r] of upgrades){
  const details=r['待选技能@毫秒#录像帧'],waiting=details==='—'?[]:details.split('|');
  assert.equal(waiting.length,+r.祈求者待选);
  for(const event of waiting)assert.match(event,/^invoker_[a-z_]+@[0-9]+#[0-9]+$/);
 }
 assert.equal(sum([...upgrades.values()],'祈求者待选'),16);
 const invoker=read(path.join(dir,'../invoker.tsv')),baseInvoker=invoker.filter(r=>manifest.has(r.比赛));
 assert.equal(by(invoker,'比赛').size,17);
 assert.equal(baseInvoker.length,14);
 for(const r of invoker){
  assert.equal(r.构建,unitRows.get(r.比赛).构建);
  assert.equal(+r.首格改变 + +r.首格重复,+r.祈唤);
  assert.match(r.开局,/^(?:[QWE]{3}|—)$/);
  assert.ok(+r.按帧末会误判<=+r.同帧切球与祈唤);
 }
 for(const [k,col] of [['quas','冰'],['wex','雷'],['exort','火'],['invoke','祈唤']])
  assert.equal(sum(baseInvoker,col),+measurements.get('invoker_'+k).阵容日志);
 assert.deepEqual(['冰','雷','火','祈唤','同帧切球与祈唤','按帧末会误判','旧球延迟移除','同刻替换','快照滞后','快照提前'].map(k=>sum(invoker,k)),
  [12331,12083,18947,5920,865,52,2,1,4799,274]);
}
module.exports={check};
