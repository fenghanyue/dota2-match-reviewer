// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165769863':[
  ['primal_beast_onslaught','badges',{"at":2359267,"views":[[2359266,1,0,1],[2359267,1,1,1],[2359699,1,1,1],[2359700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="primal_beast_onslaught" && s.kind==="modifier_stunned" && s.from===2359.267);
   assert.ok(status);
   const interval={"from":2359.267,"end":2359.7,"target":0,"expectedEnd":2361.0270001,"kind":"modifier_stunned","skill":"primal_beast_onslaught","mask":15,"flags":0,"removed":2359.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"primal_beast_onslaught","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['primal_beast_pulverize','badges',{"at":1244467,"views":[[1244466,0,0,0],[1244467,1,1,1],[1244666,1,1,1],[1244667,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="primal_beast_pulverize" && s.kind==="modifier_stunned" && s.from===1244.467);
   assert.ok(status);
   const interval={"from":1244.467,"end":1244.667,"target":0,"expectedEnd":1244.6670000000001,"kind":"modifier_stunned","skill":"primal_beast_pulverize","mask":15,"flags":0,"removed":1244.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"primal_beast_pulverize","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['primal_beast_pulverize','channels',{"at":565250,"views":[[564099,0,0,0],[564100,1,0,1],[565250,1,0,1],[566399,1,0,1],[566400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="primal_beast_pulverize" && r.cast===358);
   const expected={"key":"primal_beast_pulverize","actor":8,"cast":358,"dest":null,"elapsed":1150,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1151}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['primal_beast_rock_throw','badges',{"at":1217167,"views":[[1217166,0,0,0],[1217167,1,0,1],[1218566,1,0,1],[1218567,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="primal_beast_rock_throw" && s.kind==="modifier_stunned" && s.from===1217.167);
   assert.ok(status);
   const interval={"from":1217.167,"end":1218.567,"target":0,"expectedEnd":1218.567,"kind":"modifier_stunned","skill":"primal_beast_rock_throw","mask":15,"flags":0,"removed":1218.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"primal_beast_rock_throw","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['primal_beast_trample','badges',{"at":474533,"views":[[474532,0,0,0],[474533,1,1,1],[480032,1,0,1],[480033,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_primal_beast_trample");
   const status=statuses[8].find(s=>s.skill==="primal_beast_trample" && s.kind==="modifier_primal_beast_trample" && s.from===474.533);
   assert.ok(status);
   const interval={"from":474.533,"end":480.033,"target":8,"expectedEnd":480.033,"kind":"modifier_primal_beast_trample","skill":"primal_beast_trample","mask":15,"flags":0,"removed":480.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_primal_beast_trample","skill":"primal_beast_trample","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['primal_beast_uproar','badges',{"at":1246133,"views":[[1246132,0,0,0],[1246133,1,1,1],[1249132,1,1,0],[1249133,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_primal_beast_uproar_slow");
   const status=statuses[0].find(s=>s.skill==="primal_beast_uproar" && s.kind==="modifier_primal_beast_uproar_slow" && s.from===1246.133);
   assert.ok(status);
   const interval={"from":1246.133,"end":1249.133,"target":0,"expectedEnd":1249.133,"kind":"modifier_primal_beast_uproar_slow","skill":"primal_beast_uproar","mask":15,"flags":0,"removed":1249.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_primal_beast_uproar_slow","skill":"primal_beast_uproar","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['primal_beast_pulverize','casts',{"at":564100,"views":[[564099,0,0,0],[564100,1,0,1],[564859,1,0,1],[564860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="primal_beast_pulverize" && r.cast===358 && r.actor===8);
   const expected={"key":"primal_beast_pulverize","item":false,"actor":8,"point":[24548,17656],"aim":[16431,16453],"origin":[24548,17656],"at":564100,"cast":358,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[24549,17656]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['primal_beast_pulverize','hits',{"at":748533,"views":[[748532,0,0,0],[748533,1,1,1],[748892,1,1,1],[748893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="primal_beast_pulverize" && r.at===748533 && r.actor===8 && r.target===3);
   const expected={"key":"primal_beast_pulverize","actor":8,"at":748533,"target":3,"point":[22881,12160],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22882,12160]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
