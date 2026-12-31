'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,map,individual,all,unitRows,shots,open,revised,observations,leaps,linked,off}){
 const seenLeaps=new Set();
 for(const r of leaps){
  const id=r.比赛,k=r.内部名,key=id+'/'+k;
  assert.ok(all.has(id)&&!seenLeaps.has(key),key);
  seenLeaps.add(key);
 }
 const linkMatches=new Set(),linkKeys=new Set();
 for(const r of linked){
  const k=r.内部名,id=r.比赛,tag=id+'/'+k;
  assert.ok(all.has(id)&&!linkKeys.has(tag),tag);
  linkKeys.add(tag);linkMatches.add(id);
 }
 assert.equal(linkMatches.size,29);
 for(const [id,r] of shots)assert.equal(sum(linked.filter(x=>x.比赛===id),'其中兵野'),+r.移动消息,id);
 const examples=new Set(),changedFields=new Set();
 for(const r of off){
  const key=r.比赛+'/'+r.内部名,field=key+'/'+r.字段;
  assert.ok(manifest.has(r.比赛)&&revised.has(r.内部名),key);
  assert.ok(!changedFields.has(field)&&+r.差额!==0&&r.字段!=='施放',field);
  assert.equal(+r.启用 - +r.停用,+r.差额,field);
  changedFields.add(field);
  examples.add(key);
 }
 assert.equal(examples.size,19);
 assert.deepEqual(new Set(off.map(r=>r.内部名)),new Set(observations.map(r=>r.内部名)));
 for(const g of open)assert.ok(all.has(g.比赛)&&g.原因&&
  (g.内部名==='—'?g.原因==='未配对的兵野发射':revised.has(g.内部名)),g.比赛);
 console.log('PASS',all.size,'global unit comparisons,',sum([...unitRows.values()],'单位核对'),'positions,',
  sum([...shots.values()],'兵野发射'),'targeted launches,',examples.size,'individual rule comparisons');
}
module.exports={check};
