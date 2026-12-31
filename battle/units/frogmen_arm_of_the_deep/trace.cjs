// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['frogmen_arm_of_the_deep','badges',{"at":939067,"views":[[939066,0,0,0],[939067,1,0,0],[940266,1,0,0],[940267,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_frogmen_arm_of_the_deep_stun");
   const status=statuses[4].find(s=>s.skill==="frogmen_arm_of_the_deep" && s.kind==="modifier_frogmen_arm_of_the_deep_stun" && s.from===939.067);
   assert.ok(status);
   const interval={"from":939.067,"end":940.267,"target":4,"expectedEnd":940.267,"kind":"modifier_frogmen_arm_of_the_deep_stun","skill":"frogmen_arm_of_the_deep","mask":15,"flags":0,"removed":940.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_frogmen_arm_of_the_deep_stun","skill":"frogmen_arm_of_the_deep","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['frogmen_arm_of_the_deep','flights',{"at":939267,"views":[[939066,0,0,0],[939067,1,0,0],[939267,1,0,0],[939466,1,0,0],[939467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="frogmen_arm_of_the_deep" && r.cast===-1 && r.handle===6021);
   const expected={"key":"frogmen_arm_of_the_deep","actor":-1,"target":-1,"attack":false,"head":[15504.029820000002,21025.452356],"tail":[15398.102,21124.469],"cast":-1,"handle":6021,"from":939067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:6022}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165249190':[
  ['frogmen_arm_of_the_deep','hits',{"at":1340467,"views":[[1340466,0,0,0],[1340467,1,0,0],[1340826,1,0,0],[1340827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="frogmen_arm_of_the_deep" && r.at===1340467 && r.actor===-1 && r.target===9);
   const expected={"key":"frogmen_arm_of_the_deep","actor":-1,"at":1340467,"target":9,"point":[15653,20961],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15654,20961]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
