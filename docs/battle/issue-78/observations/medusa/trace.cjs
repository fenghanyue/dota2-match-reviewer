// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165893347':[
  ['medusa_gorgon_grasp','areas',{"at":780219,"views":[[778532,0,0,0],[778533,3,3,0],[780219,1,1,0],[780220,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="medusa_gorgon_grasp" && r.cast===627 && r.owner===0);
   const expected={"key":"medusa_gorgon_grasp","actor":0,"cast":627,"owner":0,"point":[12470.113,16398.36],"radius":250,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0.419,"normal":0,"from":778533};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_gorgon_grasp','badges',{"at":1194533,"views":[[1194532,0,0,0],[1194533,1,1,1],[1196132,1,1,1],[1196133,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_medusa_gorgon_grasp_root");
   const status=statuses[5].find(s=>s.skill==="medusa_gorgon_grasp" && s.kind==="modifier_medusa_gorgon_grasp_root" && s.from===1194.533);
   assert.ok(status);
   const interval={"from":1194.533,"end":1196.133,"target":5,"expectedEnd":1196.133,"kind":"modifier_medusa_gorgon_grasp_root","skill":"medusa_gorgon_grasp","mask":15,"flags":2,"removed":1196.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_medusa_gorgon_grasp_root","skill":"medusa_gorgon_grasp","rank":3,"benefit":false,"detail":"gorgon-root"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_gorgon_grasp','casts',{"at":778533,"views":[[778532,0,0,0],[778533,1,1,0],[779292,1,1,0],[779293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="medusa_gorgon_grasp" && r.cast===627 && r.actor===0);
   const expected={"key":"medusa_gorgon_grasp","item":false,"actor":0,"point":[13080,16266],"aim":null,"origin":[13080,16266],"at":778533,"cast":627,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13081,16266]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_gorgon_grasp','hits',{"at":1166900,"views":[[1166899,0,0,0],[1166900,1,1,1],[1167259,1,1,1],[1167260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="medusa_gorgon_grasp" && r.at===1166900 && r.actor===0 && r.target===6);
   const expected={"key":"medusa_gorgon_grasp","actor":0,"at":1166900,"target":6,"point":[15020,11347],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15021,11347]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_mystic_snake','casts',{"at":29933,"views":[[29932,0,0,0],[29933,1,1,1],[30692,1,1,1],[30693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="medusa_mystic_snake" && r.cast===11 && r.actor===0);
   const expected={"key":"medusa_mystic_snake","item":false,"actor":0,"point":[15675,16006],"aim":[16121,16131],"origin":[15675,16006],"at":29933,"cast":11,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15676,16006]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_mystic_snake','flights',{"at":30266,"views":[[29932,0,0,0],[29933,1,0,0],[30266,1,0,0],[30599,1,0,0],[30600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="medusa_mystic_snake" && r.cast===11 && r.handle===1073741859);
   const expected={"key":"medusa_mystic_snake","actor":0,"target":-1,"attack":false,"head":[15931.616541353384,16077.390977443609],"tail":[15793.57142857143,16038.142857142857],"cast":11,"handle":1073741859,"from":29933,"targetHandle":16712462};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741860}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_mystic_snake','hits',{"at":134600,"views":[[134599,0,0,0],[134600,1,1,1],[134959,1,1,1],[134960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="medusa_mystic_snake" && r.at===134600 && r.actor===0 && r.target===9);
   const expected={"key":"medusa_mystic_snake","actor":0,"at":134600,"target":9,"point":[16477,16477],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16478,16477]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_split_shot','casts',{"at":50533,"views":[[50532,0,0,0],[50533,1,1,0],[51292,1,1,0],[51293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="medusa_split_shot" && r.cast===15 && r.actor===0);
   const expected={"key":"medusa_split_shot","item":false,"actor":0,"point":[15368,15616],"aim":null,"origin":[15368,15616],"at":50533,"cast":15,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15369,15616]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_split_shot','hits',{"at":211467,"views":[[211466,0,0,0],[211467,1,1,1],[211826,1,1,1],[211827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="medusa_split_shot" && r.at===211467 && r.actor===0 && r.target===9);
   const expected={"key":"medusa_split_shot","actor":0,"at":211467,"target":9,"point":[16608,16430],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16609,16430]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['medusa_stone_gaze','casts',{"at":1163567,"views":[[1163566,0,0,0],[1163567,1,1,1],[1164326,1,1,1],[1164327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="medusa_stone_gaze" && r.cast===1027 && r.actor===0);
   const expected={"key":"medusa_stone_gaze","item":false,"actor":0,"point":[15159,11445],"aim":null,"origin":[15159,11445],"at":1163567,"cast":1027,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15160,11445]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
