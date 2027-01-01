// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167599923':[
  ['sven_gods_strength','badges',{"at":425200,"views":[[425199,0,0,0],[425200,1,1,0],[455199,1,1,0],[455200,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_sven_gods_strength");
   const status=statuses[1].find(s=>s.skill==="sven_gods_strength" && s.kind==="modifier_sven_gods_strength" && s.from===425.2);
   assert.ok(status);
   const interval={"from":425.2,"end":455.2,"target":1,"expectedEnd":455.2,"kind":"modifier_sven_gods_strength","skill":"sven_gods_strength","mask":5,"flags":0,"removed":455.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sven_gods_strength","skill":"sven_gods_strength","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_gods_strength','casts',{"at":425200,"views":[[425199,0,0,0],[425200,1,1,0],[425959,1,1,0],[425960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sven_gods_strength" && r.cast===370 && r.actor===1);
   const expected={"key":"sven_gods_strength","item":false,"actor":1,"point":[21159,12637],"aim":null,"origin":[21159,12637],"at":425200,"cast":370,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21160,12637]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_great_cleave','hits',{"at":248100,"views":[[248099,0,0,0],[248100,1,1,1],[248459,1,1,1],[248460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="sven_great_cleave" && r.at===248100 && r.actor===1 && r.target===9);
   const expected={"key":"sven_great_cleave","actor":1,"at":248100,"target":9,"point":[22562,11957],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22563,11957]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_storm_bolt','badges',{"at":1056233,"views":[[1056232,0,0,0],[1056233,1,1,1],[1057999,1,1,1],[1058000,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="sven_storm_bolt" && s.kind==="modifier_stunned" && s.from===1056.233);
   assert.ok(status);
   const interval={"from":1056.233,"end":1058,"target":5,"expectedEnd":1057.983,"kind":"modifier_stunned","skill":"sven_storm_bolt","mask":15,"flags":0,"removed":1058};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"sven_storm_bolt","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_storm_bolt','casts',{"at":43667,"views":[[43666,0,0,0],[43667,1,1,1],[44426,1,1,1],[44427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sven_storm_bolt" && r.cast===23 && r.actor===1);
   const expected={"key":"sven_storm_bolt","item":false,"actor":1,"point":[22339,10701],"aim":[22268,10987],"origin":[22339,10701],"at":43667,"cast":23,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22340,10701]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_storm_bolt','flights',{"at":43783,"views":[[43666,0,0,0],[43667,1,0,0],[43783,1,0,0],[43899,1,0,0],[43900,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="sven_storm_bolt" && r.cast===23 && r.handle===1073741924);
   const expected={"key":"sven_storm_bolt","actor":1,"target":9,"attack":false,"head":[22311.962406015038,10813.511278195489],"tail":[22339,10701],"cast":23,"handle":1073741924,"from":43667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741925}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_storm_bolt','hits',{"at":43900,"views":[[43899,0,0,0],[43900,1,1,1],[44259,1,1,1],[44260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="sven_storm_bolt" && r.at===43900 && r.actor===1 && r.target===9);
   const expected={"key":"sven_storm_bolt","actor":1,"at":43900,"target":9,"point":[22287,11009],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22288,11009]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_warcry','badges',{"at":1178400,"views":[[1178399,0,0,0],[1178400,1,1,1],[1189899,1,1,0],[1189900,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_sven_warcry");
   const status=statuses[0].find(s=>s.skill==="sven_warcry" && s.kind==="modifier_sven_warcry" && s.from===1178.4);
   assert.ok(status);
   const interval={"from":1178.4,"end":1189.9,"target":0,"expectedEnd":1189.9,"kind":"modifier_sven_warcry","skill":"sven_warcry","mask":15,"flags":0,"removed":1189.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sven_warcry","skill":"sven_warcry","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sven_warcry','casts',{"at":804467,"views":[[804466,0,0,0],[804467,1,1,1],[805226,1,1,1],[805227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sven_warcry" && r.cast===846 && r.actor===1);
   const expected={"key":"sven_warcry","item":false,"actor":1,"point":[17461.31343283582,11585.940298507463],"aim":null,"origin":[17457,11573],"at":804467,"cast":846,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17458,11573]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
