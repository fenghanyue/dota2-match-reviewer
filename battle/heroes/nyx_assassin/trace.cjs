// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['nyx_assassin_impale','badges',{"at":725567,"views":[[725566,0,0,0],[725567,1,1,1],[727332,1,1,1],[727333,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_nyx_assassin_impale");
   const status=statuses[0].find(s=>s.skill==="nyx_assassin_impale" && s.kind==="modifier_nyx_assassin_impale" && s.from===725.567);
   assert.ok(status);
   const interval={"from":725.567,"end":727.333,"target":0,"expectedEnd":727.317,"kind":"modifier_nyx_assassin_impale","skill":"nyx_assassin_impale","mask":15,"flags":0,"removed":727.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nyx_assassin_impale","skill":"nyx_assassin_impale","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nyx_assassin_impale','flights',{"at":7033,"views":[[6799,0,0,0],[6800,1,0,0],[7033,1,0,0],[7266,1,0,0],[7267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="nyx_assassin_impale" && r.cast===6 && r.handle===12);
   const expected={"key":"nyx_assassin_impale","actor":6,"target":-1,"attack":false,"head":[16228.8488764,11641.3501669],"tail":[15922.703,11428.619],"cast":6,"handle":12,"from":6800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:13}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nyx_assassin_scarab_metabolism','badges',{"at":24767,"views":[[24766,0,0,0],[24767,1,0,1],[48199,1,0,1],[48200,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_nyx_assassin_scarab_metabolism");
   const status=statuses[6].find(s=>s.skill==="nyx_assassin_scarab_metabolism" && s.kind==="modifier_nyx_assassin_scarab_metabolism" && s.from===24.767);
   assert.ok(status);
   const interval={"from":24.767,"end":48.2,"target":6,"expectedEnd":null,"kind":"modifier_nyx_assassin_scarab_metabolism","skill":"nyx_assassin_scarab_metabolism","mask":10,"flags":0,"removed":48.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nyx_assassin_scarab_metabolism","skill":"nyx_assassin_scarab_metabolism","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nyx_assassin_scarab_metabolism','innates',{"at":24800,"views":[[24799,1,0,1],[24800,1,0,1],[48266,1,0,1],[48267,1,0,1]],"slot":6},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(6,ms/1000,side).filter(r=>r.key==="nyx_assassin_scarab_metabolism");
   const expected={"key":"nyx_assassin_scarab_metabolism"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":357,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nyx_assassin_spiked_carapace','badges',{"at":1426667,"views":[[1426666,0,0,0],[1426667,1,1,1],[1428266,1,1,1],[1428267,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="nyx_assassin_spiked_carapace" && s.kind==="modifier_stunned" && s.from===1426.667);
   assert.ok(status);
   const interval={"from":1426.667,"end":1428.267,"target":0,"expectedEnd":1428.2669999999998,"kind":"modifier_stunned","skill":"nyx_assassin_spiked_carapace","mask":15,"flags":0,"removed":1428.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"nyx_assassin_spiked_carapace","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nyx_assassin_vendetta','badges',{"at":585300,"views":[[585299,0,0,0],[585300,1,1,1],[589299,1,1,1],[589300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_nyx_assassin_vendetta_break");
   const status=statuses[0].find(s=>s.skill==="nyx_assassin_vendetta" && s.kind==="modifier_nyx_assassin_vendetta_break" && s.from===585.3);
   assert.ok(status);
   const interval={"from":585.3,"end":589.3,"target":0,"expectedEnd":589.3,"kind":"modifier_nyx_assassin_vendetta_break","skill":"nyx_assassin_vendetta","mask":15,"flags":0,"removed":589.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nyx_assassin_vendetta_break","skill":"nyx_assassin_vendetta","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nyx_assassin_impale','casts',{"at":6800,"views":[[6799,0,0,0],[6800,1,1,1],[7559,1,1,1],[7560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="nyx_assassin_impale" && r.cast===6 && r.actor===6);
   const expected={"key":"nyx_assassin_impale","item":false,"actor":6,"point":[15923,11429],"aim":null,"origin":[15923,11429],"at":6800,"cast":6,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15924,11429]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nyx_assassin_impale','hits',{"at":6933,"views":[[6932,0,0,0],[6933,1,1,1],[7292,1,1,1],[7293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="nyx_assassin_impale" && r.at===6933 && r.actor===6 && r.target===1);
   const expected={"key":"nyx_assassin_impale","actor":6,"at":6933,"target":1,"point":[16244,11486],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16245,11486]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
