// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['ember_spirit_activate_fire_remnant','flights',{"at":434933,"views":[[434666,0,0,0],[434667,1,0,0],[434933,1,0,0],[435199,1,0,0],[435200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ember_spirit_activate_fire_remnant" && r.cast===330 && r.handle===1073744873);
   const expected={"key":"ember_spirit_activate_fire_remnant","actor":2,"target":-1,"attack":false,"head":[21937.17910447761,12165.373134328358],"tail":[22003.075187969924,11940.751879699248],"cast":330,"handle":1073744873,"from":434667,"targetHandle":1788186};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073744874}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_fire_remnant','flights',{"at":434666,"views":[[434199,0,0,0],[434200,1,0,0],[434666,1,0,0],[435132,1,0,0],[435133,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ember_spirit_fire_remnant" && r.cast===328 && r.handle===3043);
   const expected={"key":"ember_spirit_fire_remnant","actor":2,"target":-1,"attack":false,"head":[21951.375644620002,12096.62385396],"tail":[22003.33994782,11899.35319956],"cast":328,"handle":3043,"from":434200,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:3044}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_flame_guard','badges',{"at":34867,"views":[[34866,0,0,0],[34867,1,1,1],[43866,1,1,1],[43867,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_ember_spirit_flame_guard");
   const status=statuses[2].find(s=>s.skill==="ember_spirit_flame_guard" && s.kind==="modifier_ember_spirit_flame_guard" && s.from===34.867);
   assert.ok(status);
   const interval={"from":34.867,"end":43.867,"target":2,"expectedEnd":43.867,"kind":"modifier_ember_spirit_flame_guard","skill":"ember_spirit_flame_guard","mask":15,"flags":0,"removed":43.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"skill":"ember_spirit_flame_guard","key":"modifier_ember_spirit_flame_guard","detail":"flame-guard","rank":4};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_searing_chains','badges',{"at":387833,"views":[[387832,0,0,0],[387833,1,1,1],[389132,1,1,1],[389133,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ember_spirit_searing_chains");
   const status=statuses[5].find(s=>s.skill==="ember_spirit_searing_chains" && s.kind==="modifier_ember_spirit_searing_chains" && s.from===387.833);
   assert.ok(status);
   const interval={"from":387.833,"end":389.133,"target":5,"expectedEnd":389.13300000000004,"kind":"modifier_ember_spirit_searing_chains","skill":"ember_spirit_searing_chains","mask":15,"flags":2,"removed":389.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ember_spirit_searing_chains","skill":"ember_spirit_searing_chains","rank":3,"benefit":null,"detail":"searing-chains"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_sleight_of_fist','areas',{"at":89333,"views":[[89332,0,0,0],[89333,1,1,0],[89607,1,1,0],[89608,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ember_spirit_sleight_of_fist" && r.cast===27 && r.owner===0);
   const expected={"key":"ember_spirit_sleight_of_fist","actor":2,"cast":27,"owner":0,"point":[15752.934,15996.273],"radius":250,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_activate_fire_remnant','casts',{"at":434633,"views":[[434632,0,0,0],[434633,1,1,0],[435392,1,1,0],[435393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ember_spirit_activate_fire_remnant" && r.cast===330 && r.actor===2);
   const expected={"key":"ember_spirit_activate_fire_remnant","item":false,"actor":2,"point":[22042.089552238805,11813.194029850747],"aim":null,"origin":[22036,11834],"at":434633,"cast":330,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22037,11834]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_fire_remnant','casts',{"at":434200,"views":[[434199,0,0,0],[434200,1,1,0],[434959,1,1,0],[434960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ember_spirit_fire_remnant" && r.cast===328 && r.actor===2);
   const expected={"key":"ember_spirit_fire_remnant","item":false,"actor":2,"point":[22052,11725],"aim":null,"origin":[22052,11725],"at":434200,"cast":328,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22053,11725]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_flame_guard','casts',{"at":34867,"views":[[34866,0,0,0],[34867,1,1,1],[35626,1,1,1],[35627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ember_spirit_flame_guard" && r.cast===8 && r.actor===2);
   const expected={"key":"ember_spirit_flame_guard","item":false,"actor":2,"point":[16196,16362],"aim":null,"origin":[16196,16362],"at":34867,"cast":8,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16197,16362]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_searing_chains','casts',{"at":252600,"views":[[252599,0,0,0],[252600,1,1,1],[253359,1,1,1],[253360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ember_spirit_searing_chains" && r.cast===149 && r.actor===2);
   const expected={"key":"ember_spirit_searing_chains","item":false,"actor":2,"point":[16253,16292],"aim":null,"origin":[16253,16292],"at":252600,"cast":149,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16254,16292]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_sleight_of_fist','casts',{"at":89300,"views":[[89299,0,0,0],[89300,1,1,1],[90059,1,1,1],[90060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ember_spirit_sleight_of_fist" && r.cast===27 && r.actor===2);
   const expected={"key":"ember_spirit_sleight_of_fist","item":false,"actor":2,"point":[15736,15830],"aim":null,"origin":[15736,15830],"at":89300,"cast":27,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15737,15830]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ember_spirit_sleight_of_fist','hits',{"at":90067,"views":[[90066,0,0,0],[90067,1,1,1],[90426,1,1,1],[90427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ember_spirit_sleight_of_fist" && r.at===90067 && r.actor===2 && r.target===6);
   const expected={"key":"ember_spirit_sleight_of_fist","actor":2,"at":90067,"target":6,"point":[15773,16116],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15774,16116]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
