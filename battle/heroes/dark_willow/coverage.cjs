'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,map,supplement,more,all,shots,observations,off}){
 const wisps=supplement('wisps'),bedlamKey='dark_willow_bedlam';
 assert.equal(wisps.length,8);
 assert.equal(new Set(wisps.map(r=>r.比赛)).size,7);
 assert.equal(wisps.filter(r=>r.特效==='dark_willow_willowisp_base_attack').length,7);
 assert.ok(wisps.some(r=>r.比赛==='9169949906'&&r.特效==='dw_2021_willow_wisp_bedlam_projectile'));
 assert.equal(new Set(wisps.map(r=>r.比赛+'/'+r.到达帧+'/'+r.弹道编号)).size,wisps.length);
 assert.equal(sum(wisps,'兵野目标'),2);
 assert.equal(sum([...shots.values()],'作祟发射'),1752);
 for(const w of wisps){
  assert.ok(all.has(w.比赛)&&+w.结束毫秒>+w.发射毫秒&&+w.结束类型>=1&&+w.结束类型<=5);
  assert.ok(+w.精灵编号>0&&+w.技能编号>0&&+w.目标编号>0&&+w.起点X>0&&+w.起点Y>0);
 }
 for(const [id,r] of shots){
  assert.equal(+r.作祟同帧消失,wisps.filter(w=>w.比赛===id).length,id);
  assert.ok(+r.作祟追踪兵野<=+r.作祟发射&&+r.作祟同帧消失<=+r.作祟发射,id);
 }
 assert.ok(off.some(r=>r.内部名===bedlamKey&&r.比赛==='9165679765'&&r.字段==='弹道段'&&+r.差额===1));

 {
  const k='dark_willow_bedlam';
  for(const row of observations.filter(r=>r.内部名===k)){
   const cohort=row.样本,members=cohort==='units'?more:manifest;
   if(cohort==='v0.7.0')continue;
    assert.equal(+row.总段,sum([...members.keys()].map(id=>shots.get(id)),'作祟发射'),k+' '+cohort);
  }
 }
}
module.exports={check,
 effects:["dark_willow_bedlam"]
};
