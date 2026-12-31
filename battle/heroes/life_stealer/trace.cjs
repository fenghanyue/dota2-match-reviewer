// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['life_stealer_feast','badges',{"at":2081833,"views":[[2081832,0,0,0],[2081833,1,1,1],[2085166,1,1,1],[2085167,0,0,0]],"slot":9},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(9)||[]).filter(r=>r.key==="modifier_life_stealer_feast");
   const status=statuses[9].find(s=>s.skill==="life_stealer_feast" && s.kind==="modifier_life_stealer_feast" && s.from===2081.833);
   assert.ok(status);
   const interval={"from":2081.833,"end":2085.167,"target":9,"expectedEnd":null,"kind":"modifier_life_stealer_feast","skill":"life_stealer_feast","mask":15,"flags":0,"removed":2085.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_life_stealer_feast","skill":"life_stealer_feast","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['life_stealer_infest','badges',{"at":1059067,"views":[[1059066,0,0,0],[1059067,1,1,0],[1063366,1,1,0],[1063367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_life_stealer_infest");
   const status=statuses[0].find(s=>s.skill==="life_stealer_infest" && s.kind==="modifier_life_stealer_infest" && s.from===1059.067);
   assert.ok(status);
   const interval={"from":1059.067,"end":1063.367,"target":0,"expectedEnd":null,"kind":"modifier_life_stealer_infest","skill":"life_stealer_infest","mask":15,"flags":18,"removed":1063.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_life_stealer_infest","skill":"life_stealer_infest","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['life_stealer_open_wounds','badges',{"at":2083200,"views":[[2083199,0,0,0],[2083200,1,1,1],[2086799,1,1,1],[2086800,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_life_stealer_open_wounds");
   const status=statuses[0].find(s=>s.skill==="life_stealer_open_wounds" && s.kind==="modifier_life_stealer_open_wounds" && s.from===2083.2);
   assert.ok(status);
   const interval={"from":2083.2,"end":2086.8,"target":0,"expectedEnd":2090.2,"kind":"modifier_life_stealer_open_wounds","skill":"life_stealer_open_wounds","mask":15,"flags":0,"removed":2086.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_life_stealer_open_wounds","skill":"life_stealer_open_wounds","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['life_stealer_rage','badges',{"at":410933,"views":[[410932,0,0,0],[410933,1,1,1],[413932,1,1,1],[413933,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_life_stealer_rage");
   const status=statuses[0].find(s=>s.skill==="life_stealer_rage" && s.kind==="modifier_life_stealer_rage" && s.from===410.933);
   assert.ok(status);
   const interval={"from":410.933,"end":413.933,"target":0,"expectedEnd":413.933,"kind":"modifier_life_stealer_rage","skill":"life_stealer_rage","mask":15,"flags":0,"removed":413.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_life_stealer_rage","skill":"life_stealer_rage","rank":4,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['life_stealer_rage','casts',{"at":410933,"views":[[410932,0,0,0],[410933,1,1,1],[411692,1,1,1],[411693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="life_stealer_rage" && r.cast===265 && r.actor===0);
   const expected={"key":"life_stealer_rage","item":false,"actor":0,"point":[22461,12500],"aim":null,"origin":[22461,12500],"at":410933,"cast":265,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22462,12500]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
