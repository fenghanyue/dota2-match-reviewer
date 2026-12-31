// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['axe_battle_hunger','casts',{"at":40667,"views":[[40666,0,0,0],[40667,1,1,1],[41426,1,1,1],[41427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="axe_battle_hunger" && r.cast===12 && r.actor===6);
   const expected={"key":"axe_battle_hunger","item":false,"actor":6,"point":[22423,11327],"aim":[21739,11548],"origin":[22423,11327],"at":40667,"cast":12,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22424,11327]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_battle_hunger','hits',{"at":40667,"views":[[40666,0,0,0],[40667,1,1,1],[41026,1,1,1],[41027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="axe_battle_hunger" && r.at===40667 && r.actor===6 && r.target===0);
   const expected={"key":"axe_battle_hunger","actor":6,"at":40667,"target":0,"point":[21739,11548],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21740,11548]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_berserkers_call','casts',{"at":238333,"views":[[238332,0,0,0],[238333,1,0,1],[239092,1,0,1],[239093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="axe_berserkers_call" && r.cast===642 && r.actor===6);
   const expected={"key":"axe_berserkers_call","item":false,"actor":6,"point":[24689,17468],"aim":null,"origin":[24689,17468],"at":238333,"cast":642,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[24690,17468]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_culling_blade','casts',{"at":506533,"views":[[506532,0,0,0],[506533,1,1,1],[507292,1,1,1],[507293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="axe_culling_blade" && r.cast===1439 && r.actor===6);
   const expected={"key":"axe_culling_blade","item":false,"actor":6,"point":[10131,23573],"aim":[10056,23776],"origin":[10131,23573],"at":506533,"cast":1439,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10132,23573]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_culling_blade','hits',{"at":506533,"views":[[506532,0,0,0],[506533,1,1,1],[507292,1,1,1],[507293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="axe_culling_blade" && r.at===506533 && r.actor===6 && r.target===3);
   const expected={"key":"axe_culling_blade","actor":6,"target":3,"cast":1439,"executed":true,"point":[10056,23776],"at":506533,"amount":35,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10057,23776]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['axe_battle_hunger','badges',{"at":2236600,"views":[[2236599,0,0,0],[2236600,1,0,0],[2244032,1,0,0],[2244033,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_axe_battle_hunger");
   const status=statuses[1].find(s=>s.skill==="axe_battle_hunger" && s.kind==="modifier_axe_battle_hunger" && s.from===2236.6);
   assert.ok(status);
   const interval={"from":2236.6,"end":2244.033,"target":1,"expectedEnd":2248.6,"kind":"modifier_axe_battle_hunger","skill":"axe_battle_hunger","mask":15,"flags":0,"removed":2244.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_axe_battle_hunger","skill":"axe_battle_hunger","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_berserkers_call','badges',{"at":277033,"views":[[277032,0,0,0],[277033,1,1,1],[279132,1,1,1],[279133,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_axe_berserkers_call_armor");
   const status=statuses[1].find(s=>s.skill==="axe_berserkers_call" && s.kind==="modifier_axe_berserkers_call_armor" && s.from===277.033);
   assert.ok(status);
   const interval={"from":277.033,"end":279.133,"target":1,"expectedEnd":279.13300000000004,"kind":"modifier_axe_berserkers_call_armor","skill":"axe_berserkers_call","mask":15,"flags":0,"removed":279.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_axe_berserkers_call_armor","skill":"axe_berserkers_call","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_counter_helix','badges',{"at":2243300,"views":[[2243299,0,0,0],[2243300,1,1,1],[2244032,1,1,1],[2244033,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_axe_counter_helix_damage_reduction");
   const status=statuses[5].find(s=>s.skill==="axe_counter_helix" && s.kind==="modifier_axe_counter_helix_damage_reduction" && s.from===2243.3);
   assert.ok(status);
   const interval={"from":2243.3,"end":2244.033,"target":5,"expectedEnd":2250.3,"kind":"modifier_axe_counter_helix_damage_reduction","skill":"axe_counter_helix","mask":15,"flags":0,"removed":2244.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_axe_counter_helix_damage_reduction","skill":"axe_counter_helix","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_culling_blade','badges',{"at":1103633,"views":[[1103632,0,0,0],[1103633,1,1,0],[1109632,1,1,0],[1109633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_axe_culling_blade_boost");
   const status=statuses[0].find(s=>s.skill==="axe_culling_blade" && s.kind==="modifier_axe_culling_blade_boost" && s.from===1103.633);
   assert.ok(status);
   const interval={"from":1103.633,"end":1109.633,"target":0,"expectedEnd":1109.633,"kind":"modifier_axe_culling_blade_boost","skill":"axe_culling_blade","mask":15,"flags":0,"removed":1109.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_axe_culling_blade_boost","skill":"axe_culling_blade","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_one_man_army','badges',{"at":5067,"views":[[5066,0,0,0],[5067,1,1,0],[32666,1,1,0],[32667,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_axe_one_man_army");
   const status=statuses[1].find(s=>s.skill==="axe_one_man_army" && s.kind==="modifier_axe_one_man_army" && s.from===5.067);
   assert.ok(status);
   const interval={"from":5.067,"end":32.667,"target":1,"expectedEnd":null,"kind":"modifier_axe_one_man_army","skill":"axe_one_man_army","mask":5,"flags":0,"removed":32.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_axe_one_man_army","skill":"axe_one_man_army","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['axe_one_man_army','innates',{"at":5067,"views":[[5066,0,0,0],[5067,1,1,0],[32666,1,1,0],[32667,0,0,0]],"slot":1},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="axe_one_man_army");
   const expected={"key":"axe_one_man_army"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":901,"at":5.067,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
