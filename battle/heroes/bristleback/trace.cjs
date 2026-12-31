// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['bristleback_quill_spray','badges',{"at":38600,"views":[[38599,0,0,0],[38600,1,1,1],[53369,0,0,0],[53370,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bristleback_quill_spray");
   const status=statuses[0].find(s=>s.skill==="bristleback_quill_spray" && s.kind==="modifier_bristleback_quill_spray" && s.from===38.6);
   assert.ok(status);
   const interval={"from":38.6,"end":53.369999500000006,"target":0,"expectedEnd":53.369999500000006,"kind":"modifier_bristleback_quill_spray","skill":"bristleback_quill_spray","mask":15,"flags":0,"removed":73.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bristleback_quill_spray","skill":"bristleback_quill_spray","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bristleback_viscous_nasal_goo','badges',{"at":402833,"views":[[402832,0,0,0],[402833,1,1,1],[407832,1,1,1],[407833,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bristleback_viscous_nasal_goo");
   const status=statuses[0].find(s=>s.skill==="bristleback_viscous_nasal_goo" && s.kind==="modifier_bristleback_viscous_nasal_goo" && s.from===402.833);
   assert.ok(status);
   const interval={"from":402.833,"end":407.833,"target":0,"expectedEnd":407.833,"kind":"modifier_bristleback_viscous_nasal_goo","skill":"bristleback_viscous_nasal_goo","mask":15,"flags":0,"removed":410.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bristleback_viscous_nasal_goo","skill":"bristleback_viscous_nasal_goo","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bristleback_viscous_nasal_goo','flights',{"at":402567,"views":[[402466,0,0,0],[402467,1,0,0],[402567,1,0,0],[402666,1,0,0],[402667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="bristleback_viscous_nasal_goo" && r.cast===257 && r.handle===1073744537);
   const expected={"key":"bristleback_viscous_nasal_goo","actor":5,"target":0,"attack":false,"head":[22412.375939849626,11964.466165413534],"tail":[22362,11878],"cast":257,"handle":1073744537,"from":402467,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073744538}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bristleback_viscous_nasal_goo','casts',{"at":402500,"views":[[402499,0,0,0],[402500,1,1,1],[403259,1,1,1],[403260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bristleback_viscous_nasal_goo" && r.cast===257 && r.actor===5);
   const expected={"key":"bristleback_viscous_nasal_goo","item":false,"actor":5,"point":[22370.187969924813,11885.443609022557],"aim":[22462,12050],"origin":[22362,11878],"at":402500,"cast":257,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22363,11878]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249993':[
  ['bristleback_hairball','flights',{"at":1990933,"views":[[1990866,0,0,0],[1990867,1,0,0],[1990933,1,0,0],[1990999,1,0,0],[1991000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="bristleback_hairball" && r.cast===2318 && r.handle===14558);
   const expected={"key":"bristleback_hairball","actor":0,"target":-1,"attack":false,"head":[12187.864764200001,16998.819314599998],"tail":[12228.539,17066.777],"cast":2318,"handle":14558,"from":1990867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:14559}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bristleback_hairball','casts',{"at":1990867,"views":[[1990866,0,0,0],[1990867,1,1,0],[1991626,1,1,0],[1991627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bristleback_hairball" && r.cast===2318 && r.actor===0);
   const expected={"key":"bristleback_hairball","item":false,"actor":0,"point":[12229,17067],"aim":null,"origin":[12229,17067],"at":1990867,"cast":2318,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12230,17067]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
