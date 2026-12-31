// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166599965':[
  ['terrorblade_conjure_image','casts',{"at":126867,"views":[[126866,0,0,0],[126867,1,1,0],[127626,1,1,0],[127627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="terrorblade_conjure_image" && r.cast===69 && r.actor===1);
   const expected={"key":"terrorblade_conjure_image","item":false,"actor":1,"point":[10195,20865],"aim":null,"origin":[10195,20865],"at":126867,"cast":69,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10196,20865]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['terrorblade_metamorphosis','badges',{"at":43132,"views":[[8132,0,0,0],[8133,0,0,0],[43132,1,1,1],[43133,1,1,1]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_terrorblade_metamorphosis_transform_aura");
   const status=statuses[1].find(s=>s.skill==="terrorblade_metamorphosis" && s.kind==="modifier_terrorblade_metamorphosis_transform_aura" && s.from===8.133);
   assert.ok(status);
   const interval={"from":8.133,"end":43.133,"target":1,"expectedEnd":null,"kind":"modifier_terrorblade_metamorphosis_transform_aura","skill":"terrorblade_metamorphosis","mask":15,"flags":0,"removed":43.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_terrorblade_metamorphosis_transform_aura","skill":"terrorblade_metamorphosis","detail":"tb-form","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['terrorblade_metamorphosis','casts',{"at":8133,"views":[[8132,0,0,0],[8133,1,1,1],[8892,1,1,1],[8893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="terrorblade_metamorphosis" && r.cast===2 && r.actor===1);
   const expected={"key":"terrorblade_metamorphosis","item":false,"actor":1,"point":[15674,18875],"aim":null,"origin":[15674,18875],"at":8133,"cast":2,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15675,18875]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['terrorblade_reflection','areas',{"at":279900,"views":[[279899,0,0,0],[279900,1,1,0],[280174,1,1,0],[280175,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="terrorblade_reflection" && r.cast===226 && r.owner===0);
   const expected={"key":"terrorblade_reflection","actor":1,"cast":226,"owner":0,"point":[10312.865,20862.195],"radius":400,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['terrorblade_reflection','badges',{"at":279900,"views":[[279899,0,0,0],[279900,1,1,1],[284832,1,1,1],[284833,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_terrorblade_reflection_slow");
   const status=statuses[5].find(s=>s.skill==="terrorblade_reflection" && s.kind==="modifier_terrorblade_reflection_slow" && s.from===279.9);
   assert.ok(status);
   const interval={"from":279.9,"end":284.833,"target":5,"expectedEnd":284.9,"kind":"modifier_terrorblade_reflection_slow","skill":"terrorblade_reflection","mask":15,"flags":0,"removed":284.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_terrorblade_reflection_slow","skill":"terrorblade_reflection","rank":5,"detail":"tb-slow"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['terrorblade_reflection','casts',{"at":279900,"views":[[279899,0,0,0],[279900,1,1,0],[280659,1,1,0],[280660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="terrorblade_reflection" && r.cast===226 && r.actor===1);
   const expected={"key":"terrorblade_reflection","item":false,"actor":1,"point":[9952,20264],"aim":null,"origin":[9952,20264],"at":279900,"cast":226,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9953,20264]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['terrorblade_sunder','casts',{"at":577000,"views":[[576999,0,0,0],[577000,1,1,1],[577759,1,1,1],[577760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="terrorblade_sunder" && r.cast===510 && r.actor===1);
   const expected={"key":"terrorblade_sunder","item":false,"actor":1,"point":[10070,19840],"aim":null,"origin":[10070,19840],"at":577000,"cast":510,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10071,19840]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['terrorblade_sunder','hits',{"at":577000,"views":[[576999,0,0,0],[577000,1,1,1],[577359,1,1,1],[577360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="terrorblade_sunder" && r.at===577000 && r.actor===1 && r.target===5);
   const expected={"key":"terrorblade_sunder","actor":1,"at":577000,"target":5,"point":[10255,20307],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10256,20307]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
