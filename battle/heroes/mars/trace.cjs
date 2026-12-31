// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['mars_arena_of_blood','areas',{"at":1046200,"views":[[1046166,0,0,0],[1046167,1,1,1],[1046200,1,1,1],[1051799,1,1,1],[1051800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="mars_arena_of_blood" && r.cast===1118 && r.owner===14108475);
   const expected={"key":"mars_arena_of_blood","actor":8,"cast":1118,"owner":14108475,"point":[11849.4375,21621.188],"radius":550,"warning":true,"shape":1,"unit":false,"unitKey":null,"axis":null,"phase":0.033,"normal":5600,"from":1046167,"remaining":5600};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:551}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mars_bulwark','badges',{"at":1434367,"views":[[1434366,0,0,0],[1434367,1,1,1],[1442532,1,1,0],[1442533,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_mars_bulwark");
   const status=statuses[3].find(s=>s.skill==="mars_bulwark" && s.kind==="modifier_mars_bulwark" && s.from===1434.367);
   assert.ok(status);
   const interval={"from":1434.367,"end":1442.533,"target":3,"expectedEnd":null,"kind":"modifier_mars_bulwark","skill":"mars_bulwark","mask":15,"flags":0,"removed":1442.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_mars_bulwark","skill":"mars_bulwark","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mars_dauntless','innates',{"at":50733,"views":[[50732,1,0,1],[50733,1,0,1],[52732,1,0,1],[52733,1,0,1]],"slot":8},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(8,ms/1000,side).filter(r=>r.key==="mars_dauntless");
   const expected={"key":"mars_dauntless"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":413,"at":50.733,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mars_spear','flights',{"at":164283,"views":[[163966,0,0,0],[163967,1,0,1],[164283,1,0,1],[164599,1,0,1],[164600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="mars_spear" && r.cast===89 && r.handle===851);
   const expected={"key":"mars_spear","actor":8,"target":-1,"attack":false,"head":[22445.252279919998,11069.977784800001],"tail":[22447.37637112,11405.9711128],"cone":[22448.049,11512.369,125,125],"cast":89,"handle":851,"from":163967,"targetHandle":0,"origin":[22448.049,11512.369],"width":125};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:852}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
