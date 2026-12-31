'use strict';
const assert=require('node:assert/strict');
function check({by,sum,manifest,supplement,more,all,open,observations}){
 const echoChecks=by(supplement('echoes'),'比赛');
 for(const [id,r] of echoChecks){
  assert.ok(all.has(id),id);
  assert.equal(+r.残影,+r.发射配对 + +r.待查,id);
  assert.ok(+r.发射配对<=+r.唯一起点&&+r.唯一起点<=Math.min(+r.匿名发射,+r.残影),id);
  assert.ok(+r.同源状态<=+r.发射配对&&+r.其中兵野<=+r.发射配对,id);
  assert.ok(+r.目标距离至多1<=+r.目标可查&&+r.目标可查<=+r.发射配对,id);
  assert.equal(+r.待查,open.filter(g=>g.比赛===id&&g.内部名==='kez_falcon_rush').length,id);
 }
 for(const [cohort,members] of [['main',manifest],['units',more]]){
  const data=[...echoChecks.values()].filter(r=>members.has(r.比赛));
  const r=observations.find(x=>x.内部名==='kez_falcon_rush'&&x.样本===cohort);
  assert.equal(sum(data,'施放'),+r.全部实例,cohort);
  assert.equal(sum(data,'发射配对'),+r.总段,cohort);
 }
}
module.exports={check,
 effects:["kez_falcon_rush"]
};
