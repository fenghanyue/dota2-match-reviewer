// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167599490':[
  ['leshrac_diabolic_edict','casts',{"at":629633,"views":[[629632,0,0,0],[629633,1,1,1],[630392,1,1,1],[630393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="leshrac_diabolic_edict" && r.cast===580 && r.actor===2);
   const expected={"key":"leshrac_diabolic_edict","item":false,"actor":2,"point":[10541.526315789473,17876.90977443609],"aim":null,"origin":[10545,17865],"at":629633,"cast":580,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10546,17865]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['leshrac_greater_lightning_storm','casts',{"at":2308200,"views":[[2308199,0,0,0],[2308200,1,1,1],[2308959,1,1,1],[2308960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="leshrac_greater_lightning_storm" && r.cast===3158 && r.actor===2);
   const expected={"key":"leshrac_greater_lightning_storm","item":false,"actor":2,"point":[22713,19120],"aim":null,"origin":[22713,19120],"at":2308200,"cast":3158,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22714,19120]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['leshrac_lightning_storm','casts',{"at":50500,"views":[[50499,0,0,0],[50500,1,1,1],[51259,1,1,1],[51260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="leshrac_lightning_storm" && r.cast===29 && r.actor===2);
   const expected={"key":"leshrac_lightning_storm","item":false,"actor":2,"point":[15017,15524],"aim":null,"origin":[15017,15524],"at":50500,"cast":29,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15018,15524]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['leshrac_pulse_nova','casts',{"at":386033,"views":[[386032,0,0,0],[386033,1,1,1],[386792,1,1,1],[386793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="leshrac_pulse_nova" && r.cast===302 && r.actor===2);
   const expected={"key":"leshrac_pulse_nova","item":false,"actor":2,"point":[16277.880597014926,16085.388059701492],"aim":null,"origin":[16270,16078],"at":386033,"cast":302,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16271,16078]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['leshrac_split_earth','badges',{"at":629300,"views":[[629299,0,0,0],[629300,1,1,1],[630899,1,1,1],[630900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="leshrac_split_earth" && s.kind==="modifier_stunned" && s.from===629.3);
   assert.ok(status);
   const interval={"from":629.3,"end":630.9,"target":5,"expectedEnd":630.9,"kind":"modifier_stunned","skill":"leshrac_split_earth","mask":15,"flags":0,"removed":630.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"leshrac_split_earth","rank":1,"benefit":false,"detail":"earth-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['leshrac_split_earth','casts',{"at":250667,"views":[[250666,0,0,0],[250667,1,1,1],[251426,1,1,1],[251427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="leshrac_split_earth" && r.cast===192 && r.actor===2);
   const expected={"key":"leshrac_split_earth","item":false,"actor":2,"point":[16230,15923],"aim":null,"origin":[16230,15923],"at":250667,"cast":192,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16231,15923]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['leshrac_split_earth','hits',{"at":251033,"views":[[251032,0,0,0],[251033,1,1,1],[251392,1,1,1],[251393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="leshrac_split_earth" && r.at===251033 && r.actor===2 && r.target===7);
   const expected={"key":"leshrac_split_earth","actor":2,"at":251033,"target":7,"point":[16344,16522],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16345,16522]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
