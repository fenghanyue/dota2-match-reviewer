'use strict';
const assert=require('node:assert/strict');
function check({manifest,fields,forms,counts,map,supplement,more,observations}){
 // A single cast can appear under several conditions. Compare fields within
 // one condition rather than adding their instance counts across conditions.
 const condition=r=>r.内部名+'\t'+r.变体或条件;
 const oldForms=new Map(forms.map(r=>[condition(r),r])),listedForms=new Set();
 const updates=supplement('forms');
 for(const r of updates){
  const key=condition(r),old=oldForms.get(key);
  assert.ok(r.内部名&&r.变体或条件&&!listedForms.has(key),key);
  listedForms.add(key);
  assert.ok(['新组合','补到样本','同局变化','本轮机制'].includes(r.类别),key);
  if(['新组合','补到样本'].includes(r.类别)){
   assert.equal(r.现实例,'0',key);
   assert.ok(+r.追加实例>0,key);
   if(r.类别==='补到样本')assert.equal(r.来源,'版本定义',key);
  }
  if(r.类别==='本轮机制')assert.ok(observations.some(x=>x.内部名===r.内部名),key);
  for(const k of ['实例','目标句柄','区域','弹道','施放专项数','施放专项符合'])
   assert.equal(r['原'+k],old?.[k]||'0',key+' '+k);
  for(const [p,source] of [['现',manifest],['追加',more]]){
   const n=+r[p+'实例'],passed=+r[p+'施放专项符合'];
   assert.ok(passed<=+r[p+'施放专项数']&&+r[p+'施放专项数']<=n,key);
   for(const field of ['目标句柄','区域','弹道'])assert.ok(+r[p+field]<=n,key+' '+field);
   if(n)assert.ok(source.has(r[p+'举例'].split('@')[0]),key+' '+p);
   if(r[p+'结论']==='已验证')assert.ok(n>0&&n===passed&&!r.变体或条件.includes('/'),key);
  }
 }
 for(const r of forms)if(observations.some(x=>x.内部名===r.内部名))assert.ok(listedForms.has(condition(r)));
 console.log('PASS',updates.length,'changes and conditions reviewed');
}
module.exports={check};
