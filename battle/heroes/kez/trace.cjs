// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166429977':[
  ['kez_falcon_rush','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="kez_falcon_rush" && r.cast===2511 && r.handle===1073751449);
   const expected={"key":"kez_falcon_rush","actor":6,"target":-1,"attack":false,"head":[14578.5,11676],"tail":[14668,11776],"cast":2511,"handle":1073751449,"from":1749833,"targetHandle":11077457};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(1749900);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073751450}),assert.AssertionError);
   const views=[[1749832,0,0,0],[1749833,1,0,0],[1749900,1,0,0],[1749966,1,0,0],[1749967,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_talon_toss','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_kez_talon_toss_silence");
   const status=statuses[0].find(s=>s.skill==="kez_talon_toss" && s.kind==="modifier_kez_talon_toss_silence" && s.from===1128.267);
   assert.ok(status);
   const interval={"from":1128.267,"end":1131.033,"target":0,"expectedEnd":1131.017,"kind":"modifier_kez_talon_toss_silence","skill":"kez_talon_toss","mask":15,"flags":4,"removed":1131.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kez_talon_toss_silence","skill":"kez_talon_toss","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1128267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1128266,0,0,0],[1128267,1,1,1],[1131032,1,1,1],[1131033,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_talon_toss','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="kez_talon_toss" && r.cast===606 && r.handle===1073745198);
   const expected={"key":"kez_talon_toss","actor":6,"target":1,"attack":false,"head":[21360.878787878788,9629.757575757576],"tail":[21548,9847],"cast":606,"handle":1073745198,"from":594167,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(594317);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745199}),assert.AssertionError);
   const views=[[594166,0,0,0],[594167,1,0,0],[594317,1,0,0],[594466,1,0,0],[594467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
