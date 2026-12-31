// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_sphere','actions',{"at":2647200,"views":[[2647199,0,0,0],[2647200,1,1,0],[2647959,1,1,0],[2647960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="item_sphere" && r.at===2647200);
   const expected={"key":"item_sphere","actor":2,"point":[19873,19513],"at":2647200,"type":2};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:2647201}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_sphere','badges',{"at":2746567,"views":[[2746566,0,0,0],[2746567,1,1,1],[2760566,0,0,0],[2760567,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_item_sphere_target");
   const status=statuses[8].find(s=>s.skill==="item_sphere" && s.kind==="modifier_item_sphere_target" && s.from===2746.567);
   assert.ok(status);
   const interval={"from":2746.567,"end":2760.567,"target":8,"expectedEnd":2760.567,"kind":"modifier_item_sphere_target","skill":"item_sphere","mask":15,"flags":0,"removed":2760.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_sphere_target","skill":"item_sphere","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_sphere','casts',{"at":2746567,"views":[[2746566,0,0,0],[2746567,1,1,1],[2748016,1,1,1],[2748017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_sphere" && r.cast===3209 && r.actor===5);
   const expected={"key":"item_sphere","item":true,"actor":5,"point":[13714,10314],"aim":[13962,10112],"origin":[13714,10314],"at":2746567,"cast":3209,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13715,10314]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
