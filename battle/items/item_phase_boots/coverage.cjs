'use strict';
const assert=require('node:assert/strict');
function check({sum,manifest,map,more,games,equipment,open,observations}){
 for(const id of games.keys()){
  const i=equipment.get(id);
  const pending=open.filter(g=>g.比赛===id);
  assert.equal(+i.相位鞋使用,+i.现符合 + +i.终场截断 + +i.其余待查,id);
  assert.equal(+i.熊灵使用 - +i.熊灵跟随,pending.filter(g=>g.内部名==='item_phase_boots').length,id);
 }

 {
  const k='item_phase_boots';
  for(const row of observations.filter(r=>r.内部名===k)){
   const cohort=row.样本,members=cohort==='units'?more:manifest;
   const items=[...members.keys()].map(id=>equipment.get(id));
   assert.equal(+row.专项符合,sum(items,cohort==='v0.7.0'?'原符合':'现符合'),k);
  }
 }
}
module.exports={check,
 effects:["item_phase_boots"]
};
