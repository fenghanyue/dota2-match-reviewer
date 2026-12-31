// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['tusk_snowball','flights',{"at":559116,"views":[[558999,0,0,0],[559000,1,0,0],[559116,1,0,0],[559232,1,0,0],[559233,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tusk_snowball" && r.cast===-1 && r.handle===1073745748);
   const expected={"key":"tusk_snowball","actor":-1,"target":-1,"attack":false,"head":[17496.962686567163,20442.4776119403],"tail":[17470,20555],"cast":-1,"handle":1073745748,"from":559000,"targetHandle":10373511};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745749}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166159915':[
  ['tusk_bitter_chill','badges',{"at":339133,"views":[[339132,0,0,0],[339133,1,1,1],[340399,1,1,1],[340400,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tusk_tag_team_attack_slow");
   const status=statuses[0].find(s=>s.skill==="tusk_bitter_chill" && s.kind==="modifier_tusk_tag_team_attack_slow" && s.from===339.133 && s.auraSerial===10178);
   assert.ok(status);
   const interval={"from":339.133,"end":340.4,"target":0,"expectedEnd":339.633,"kind":"modifier_tusk_tag_team_attack_slow","skill":"tusk_bitter_chill","mask":15,"flags":8,"removed":340.4,"auraSerial":10178};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tusk_tag_team_attack_slow","skill":"tusk_bitter_chill","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tusk_ice_shards','flights',{"at":49167,"views":[[48666,0,0,0],[48667,1,0,0],[49167,1,0,1],[49666,1,0,1],[49667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tusk_ice_shards" && r.cast===10 && r.handle===144);
   const expected={"key":"tusk_ice_shards","actor":7,"target":-1,"attack":false,"head":[22243.57495,10626.276725],"tail":[22514.907934,10722.829337],"cast":10,"handle":144,"from":48667,"targetHandle":0,"origin":[22808.852,10827.428]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:145}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tusk_tag_team','badges',{"at":2312900,"views":[[2312899,0,0,0],[2312900,1,1,1],[2316366,1,1,1],[2316367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tusk_tag_team");
   const status=statuses[0].find(s=>s.skill==="tusk_tag_team" && s.kind==="modifier_tusk_tag_team" && s.from===2312.9 && s.auraSerial===87635);
   assert.ok(status);
   const interval={"from":2312.9,"end":2316.367,"target":0,"expectedEnd":2313.4,"kind":"modifier_tusk_tag_team","skill":"tusk_tag_team","mask":15,"flags":8,"removed":2316.367,"auraSerial":87635};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tusk_tag_team","skill":"tusk_tag_team","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tusk_walrus_punch','badges',{"at":2314000,"views":[[2313999,0,0,0],[2314000,1,1,1],[2315766,1,1,1],[2315767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tusk_walrus_punch_slow");
   const status=statuses[0].find(s=>s.skill==="tusk_walrus_punch" && s.kind==="modifier_tusk_walrus_punch_slow" && s.from===2314);
   assert.ok(status);
   const interval={"from":2314,"end":2315.767,"target":0,"expectedEnd":2315.75,"kind":"modifier_tusk_walrus_punch_slow","skill":"tusk_walrus_punch","mask":15,"flags":0,"removed":2315.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tusk_walrus_punch_slow","skill":"tusk_walrus_punch","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tusk_ice_shards','casts',{"at":48700,"views":[[48699,0,0,0],[48700,1,0,1],[49459,1,0,1],[49460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tusk_ice_shards" && r.cast===10 && r.actor===7);
   const expected={"key":"tusk_ice_shards","item":false,"actor":7,"point":[22809,10827],"aim":null,"origin":[22809,10827],"at":48700,"cast":10,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22810,10827]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tusk_ice_shards','hits',{"at":49467,"views":[[49466,0,0,0],[49467,1,0,1],[49826,1,0,1],[49827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tusk_ice_shards" && r.at===49467 && r.actor===7 && r.target===4);
   const expected={"key":"tusk_ice_shards","actor":7,"at":49467,"target":4,"point":[21843,10293],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21844,10293]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tusk_snowball','hits',{"at":249500,"views":[[249499,0,0,0],[249500,1,1,1],[249859,1,1,1],[249860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tusk_snowball" && r.at===249500 && r.actor===7 && r.target===1);
   const expected={"key":"tusk_snowball","actor":7,"at":249500,"target":1,"point":[14439,16895],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14440,16895]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tusk_walrus_punch','casts',{"at":657500,"views":[[657499,0,0,0],[657500,1,1,1],[658259,1,1,1],[658260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tusk_walrus_punch" && r.cast===444 && r.actor===7);
   const expected={"key":"tusk_walrus_punch","item":false,"actor":7,"point":[16976,18429],"aim":null,"origin":[16976,18429],"at":657500,"cast":444,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16977,18429]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
