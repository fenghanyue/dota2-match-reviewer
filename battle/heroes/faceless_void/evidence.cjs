'use strict';
const assert=require('node:assert/strict');
const sphere='faceless_void_chronosphere';
module.exports=[
 {
  order: 2,
  ids: ['9165034472','9165679289'],
  check({id,regions,field,count,unique}){
   const n=id==='9165034472'?9:8;
   count(sphere,n);
   field(sphere,'效果实体、粒子与半径 500',unique(regions(sphere)
     .filter(z=>(z[9]&7)===7&&z[6]===500&&z[19]>=0&&z[19]<1000).map(z=>z[2])),n);
  }
 },
 {
  order: 11,
  ids: ['9165034472'],
  check({field,getStatus}){
   const ability='faceless_void_chronosphere',name='modifier_faceless_void_chronosphere_freeze',n=26;
   const timing=getStatus().get(ability+'/'+name);
   assert.equal(timing.entities,n);assert.equal(timing.logs,n);
   assert.equal(timing.visibleDrift,0);assert.equal(timing.ambiguous,0);
   field(ability,'战斗日志和实体的起止偏差均在 70 毫秒内',timing.ends-timing.late,n);
  }
 },
 {
  order: 13,
  ids: ['9165034472'],
  check({regions,field}){
   field(sphere,'末次点击与中心距离小于 1',regions(sphere).filter(r=>r[24]>=0&&r[24]<1000).length,4);
  }
 },
 {
  order: 27,
  ids: ['9165034472'],
  check({model,key,field}){
   field(sphere,'活人受控 5→4→3→0',[[1848.565,5],[1849.167,4],[1850,3],[1850.767,0]].filter(([s,n])=>
    ([...model.at(s).badges].filter(([,a])=>a.some(x=>x.key==='modifier_faceless_void_chronosphere_freeze')).length===n)).length,4,1845867);
  }
 }
];
