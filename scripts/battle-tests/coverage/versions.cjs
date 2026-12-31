'use strict';
const assert=require('node:assert/strict');
function check({report,manifest,ids,blind,fields,independent,confirmation,radius,inventory,forms,counts,heroes,entries,versions,patchIndex,itemHistory,measurements,cat,meta,rawInnates,passives,map}){
 assert.equal(patchIndex.size,120);
 assert.equal(versions.at(-1).补丁,'7.42a');
 assert.ok(versions.every(r=>/^[a-f0-9]{64}$/.test(r.SHA256)));
 assert.equal(itemHistory.size,81);
 for(const [k,r] of itemHistory){
  const item=entries.get(k);
  assert.equal(item.类型,'物品');
  assert.equal(item.结论,r.实录结论,k);
  assert.equal(item.局数,r.实录局数,k);
  assert.equal(measurements.get(k).持有局数,r.持有局数,k);
  assert.ok(patchIndex.get(r.末次移出补丁)<=patchIndex.get(r.最近条目补丁),k);
  const recorded=r.中立级别||+r.实录局数||+r.持有局数;
  assert.equal(r.复查依据,recorded?'当前中立池或实录有记录':
   r.末次移出补丁===r.最近条目补丁?'末次条目为移出':'移出后另有更新',k);
 }
 const identity=report('identity');
 assert.equal(identity.length,inventory.length);
 assert.ok(identity.every(r=>/^[a-f0-9]{64}$/.test(r.定义摘要)));
 assert.equal(heroes.size,128);
 assert.equal(entries.size,fields.length);
 for(const r of inventory){
  assert.ok(r.内部名&&r.来源&&r.预期表现&&r.规则&&r.理由或待查,r.内部名);
  if(r.结论==='已验证')assert.ok(+r.局数>0&&r.举例&&r.已核字段,r.内部名);
 }
 for(const k of Object.keys(cat.heroes))assert.ok(heroes.has(k),k);
 // The independent raw reader includes every innate, even when a hero's
 // visible skill or a passive attribute needs no hidden status in the UI.
 const allInnates=Object.keys(meta).filter(k=>meta[k][2]&&entries.get(k)?.类型==='技能').sort();
 assert.equal(allInnates.length,129);
 assert.equal(new Set(rawInnates.map(r=>r.所属英雄)).size,128);
 assert.deepEqual([...new Set(rawInnates.map(r=>r.内部名))].sort(),allInnates);
 assert.equal(new Set(rawInnates.map(r=>r.比赛)).size,27);
 const independentInnates=new Set(),spans=new Map();
 for(const r of rawInnates){
  const id=r.比赛+'/'+r.内部名;
  assert.ok(ids.has(r.比赛)&&!independentInnates.has(id),id);
  independentInnates.add(id);
  assert.ok(!['blind','confirmation','radius'].includes(manifest.get(r.比赛).group));
  assert.equal(entries.get(r.内部名).所属英雄,r.所属英雄);
  assert.equal(+r.层数变化>0,+r.首次变化毫秒>=0,id);
  assert.equal(+r.序号数>0,+r.首次对应状态毫秒>=0,id);
  if(+r.首次对应状态毫秒>=0)assert.ok(+r.英雄句柄>0&&+r.首次采到毫秒>=0&&r.本人状态);
 }
 for(const r of passives){
  const k=r.内部名;
  assert.ok(ids.has(r.比赛)&&meta[k][2]&&entries.get(k).所属英雄===r.所属英雄);
  assert.ok(/^modifier_[a-z0-9_]+$/.test(r.状态名)&&+r.槽位>=0&&+r.槽位<10);
  assert.ok(+r.计数时段>=+r.序号数&&+r.序号数>0&&+r.计数时段>=+r.正计数时段);
  assert.equal(+r.同一状态计数变化>0,!!r.首次变化毫秒);
  assert.ok(+r.起止检查>0&&+r.起止检查>=+r.存活检查);
  assert.equal(r.起止检查,r.敌方隐藏检查);
  spans.set(k,(spans.get(k)||0)+ +r.计数时段);
 }
 for(const [k,n] of spans)assert.ok(entries.get(k).已核字段.includes('先天计数时段×'+n),k);
 for(const k of [...Object.keys(meta),...Object.keys(cat.abilities),...Object.keys(cat.items).map(k=>'item_'+k)])
  assert.ok(entries.has(k),k);
 for(const r of forms){
  assert.ok(entries.has(r.内部名)&&r.变体或条件&&r.来源);
  assert.ok(+r.盲测 + +r.复核 + +r.半径复测<=+r.实例);
  assert.ok(+r.施放专项符合<=+r.施放专项数&&+r.施放专项数<=+r.实例);
  if(r.结论==='已验证'){
   assert.equal(+r.施放专项符合,+r.实例);
   assert.ok(+r.实例>0&&!r.变体或条件.includes('/'));
  }
  if(+r.实例)assert.ok(r.举例);
 }
 for(const r of counts){
  const rows=r.类别==='形态条件'?forms:inventory.filter(x=>x.类型===r.类别);
  assert.equal(+r.合计,rows.length);
  let n=0;
  for(const k of Object.keys(r).slice(2)){
   assert.equal(+r[k],rows.filter(x=>x.结论===k).length);
   n+=+r[k];
  }
  assert.equal(n,rows.length);
 }
}
module.exports={check};
