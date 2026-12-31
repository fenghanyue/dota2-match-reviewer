// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['item_ash_legion_shield','casts',{"at":1485100,"views":[[1485099,0,0,0],[1485100,1,1,1],[1486549,1,1,1],[1486550,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_ash_legion_shield" && r.cast===2275 && r.actor===1);
   const expected={"key":"item_ash_legion_shield","item":true,"actor":1,"point":[11537.165413533834,17058.556390977443],"aim":null,"origin":[11548,17051],"at":1485100,"cast":2275,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11549,17051]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_ash_legion_shield','badges',{"at":1047800,"views":[[1047799,0,0,0],[1047800,1,1,1],[1051299,1,1,1],[1051300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_ash_legion_shield");
   const status=statuses[0].find(s=>s.skill==="item_ash_legion_shield" && s.kind==="modifier_item_ash_legion_shield" && s.from===1047.8);
   assert.ok(status);
   const interval={"from":1047.8,"end":1051.3,"target":0,"expectedEnd":1053.8,"kind":"modifier_item_ash_legion_shield","skill":"item_ash_legion_shield","mask":15,"flags":0,"removed":1051.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_ash_legion_shield","skill":"item_ash_legion_shield","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166599844':[
  ['item_ash_legion_shield','areas',{"at":722000,"views":[[721999,0,0,0],[722000,1,1,1],[724799,1,1,1],[724800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_ash_legion_shield" && r.cast===577 && r.owner===1919748);
   const expected={"key":"item_ash_legion_shield","actor":6,"cast":577,"owner":1919748,"point":[15089.344,14883.031],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":6000,"from":722000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
