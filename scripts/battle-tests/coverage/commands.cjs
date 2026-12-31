'use strict';
const assert=require('node:assert/strict');
function check({sum,entries,meta,map,all,games,aims,delayed,mixed,dualKeys,orderCounts}){
 const aimKeys=new Set();
 for(const r of aims){
  const tag=r.比赛+'/'+r.内部名;
  assert.equal(all.get(r.比赛)?.group,r.分组,tag);
  assert.ok(!aimKeys.has(tag),tag);
  aimKeys.add(tag);
  assert.equal(+r.施放,+r.点地候选 + +r.单位候选 + +r.其他或缺指令,tag);
  assert.equal(+r.单位候选,+r.同名主英雄 + +r.同名其他单位 + +r.单位指令未印证,tag);
  assert.ok(+r.点地另有目标日志<=+r.点地候选,tag);
 }
 const ordersUsed=new Set();
 for(const r of delayed){
  const key=r.比赛+'/'+r.施法者+'/'+r.指令帧+'/'+r.指令序号;
  assert.ok(all.has(r.比赛)&&+r.技能编号>0&&+r.施法者>0&&r.内部名&&!r.内部名.startsWith('item_'),key);
  assert.equal(+r.到达帧- +r.指令帧,+r.相隔帧,key);
  assert.ok(+r.相隔帧>90&&+r.相隔帧<=120,key);
  assert.ok(r.指令类型==='5'&&r.单位目标==='—'||r.指令类型==='6'&&+r.单位目标>0,key);
  assert.ok(!ordersUsed.has(key),key);ordersUsed.add(key);
 }
 console.log('PASS',aims.length,'skill/match combinations and',delayed.length,'delayed orders');

 assert.equal(delayed.length,150);
 assert.equal(new Set(delayed.map(r=>r.比赛)).size,52);
 assert.equal(new Set(delayed.map(r=>r.内部名)).size,43);
 assert.equal(delayed.filter(r=>r.指令类型==='5').length,101);
 const orderGroups=new Set(),mixedKeys=new Set(mixed.map(r=>r.内部名));
 for(const r of [...games.values(),...mixed]){
  const tag=r.比赛||r.内部名;
  const [total,point,unit,other,missing,raw,bound,self]=orderCounts([r]);
  assert.ok(total>0&&point>=0&&other>=0&&missing>=0&&self>=0&&self<=bound&&bound<=unit,tag);
  assert.equal(total,point+unit+other+missing,tag);
  assert.equal(raw,point+unit,tag);
 }
 assert.deepEqual(orderCounts([...games.values()]),[542931,142642,116499,254062,29728,259141,115641,14652]);
 assert.deepEqual(orderCounts(mixed),[56729,37763,10829,7815,322,48592,10664,1600]);
 assert.equal(mixedKeys.size,38);
 assert.equal([...mixedKeys].filter(k=>entries.get(k).类型==='物品').length,5);
 for(const r of mixed){
  const k=r.内部名,tag=k+'/'+r.神杖+'/'+r.魔晶;
  assert.ok(!orderGroups.has(tag),tag);
  orderGroups.add(tag);
  assert.match(r.神杖+r.魔晶,/^[01]{2}$/,tag);
  assert.equal(r.名称,entries.get(k).名称,k);
  const flags=meta[k]?.[0];
  assert.deepEqual([r.定义点地,r.定义单位],[16n,8n].map(mask=>flags?(BigInt(flags)&mask?'1':'0'):'—'),k);
  for(const [n,example] of [[r.点地候选,r.点地举例],[r.单位候选,r.单位举例]]){
   if(+n===0)assert.equal(example,'—',tag);
   else{
    const [id,tick]=example.split('@');
    assert.ok(games.has(id)&&Number.isInteger(+tick)&&+tick>0,tag);
   }
  }
 }
 assert.equal(dualKeys.length,20);
 for(const k of mixedKeys){
  const [total,point,unit,other,missing]=orderCounts(mixed.filter(r=>r.内部名===k));
  assert.ok(point>0&&unit>0,k);
  if(dualKeys.includes(k)){
   const rows=aims.filter(r=>r.内部名===k);
   assert.deepEqual([total,point,unit,other+missing],['施放','点地候选','单位候选','其他或缺指令']
    .map(c=>sum(rows,c)),k);
  }
 }
 for(const k of dualKeys)assert.ok(mixedKeys.has(k),k);
 console.log('PASS',mixedKeys.size,'entries with point and unit commands, including',dualKeys.length,'dual definitions');
}
module.exports={check};
