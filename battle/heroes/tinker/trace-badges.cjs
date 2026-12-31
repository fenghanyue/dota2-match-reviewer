// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['tinker_keen_teleport','badges',{"at":2117600,"views":[[2117599,0,0,0],[2117600,1,1,0],[2120599,1,1,0],[2120600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_boots_of_travel_incoming");
   const status=statuses[0].find(s=>s.skill==="tinker_keen_teleport" && s.kind==="modifier_boots_of_travel_incoming" && s.from===2117.6);
   assert.ok(status);
   const interval={"from":2117.6,"end":2120.6,"target":0,"expectedEnd":null,"kind":"modifier_boots_of_travel_incoming","skill":"tinker_keen_teleport","mask":5,"flags":0,"removed":2120.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_boots_of_travel_incoming","skill":"tinker_keen_teleport","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_laser','badges',{"at":2140567,"views":[[2140566,0,0,0],[2140567,1,1,1],[2145066,1,1,1],[2145067,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_tinker_laser_blind");
   const status=statuses[3].find(s=>s.skill==="tinker_laser" && s.kind==="modifier_tinker_laser_blind" && s.from===2140.567);
   assert.ok(status);
   const interval={"from":2140.567,"end":2145.067,"target":3,"expectedEnd":2145.067,"kind":"modifier_tinker_laser_blind","skill":"tinker_laser","mask":15,"flags":0,"removed":2145.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_laser_blind","skill":"tinker_laser","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','badges',{"at":1341167,"views":[[1341166,0,0,0],[1341167,1,1,1],[1344432,1,1,1],[1344433,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tinker_repair_bots");
   const status=statuses[0].find(s=>s.skill==="tinker_march_of_the_machines" && s.kind==="modifier_tinker_repair_bots" && s.from===1341.167);
   assert.ok(status);
   const interval={"from":1341.167,"end":1344.433,"target":0,"expectedEnd":1345.167,"kind":"modifier_tinker_repair_bots","skill":"tinker_march_of_the_machines","mask":15,"flags":0,"removed":1344.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_repair_bots","skill":"tinker_march_of_the_machines","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_rearm','badges',{"at":379100,"views":[[379099,0,0,0],[379100,1,1,1],[381866,1,1,1],[381867,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_tinker_rearm");
   const status=statuses[3].find(s=>s.skill==="tinker_rearm" && s.kind==="modifier_tinker_rearm" && s.from===379.1);
   assert.ok(status);
   const interval={"from":379.1,"end":381.867,"target":3,"expectedEnd":381.85,"kind":"modifier_tinker_rearm","skill":"tinker_rearm","mask":15,"flags":0,"removed":381.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_rearm","skill":"tinker_rearm","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_warp_grenade','badges',{"at":2323367,"views":[[2323366,0,0,0],[2323367,1,1,1],[2326366,1,1,0],[2326367,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_tinker_warp_grenade");
   const status=statuses[3].find(s=>s.skill==="tinker_warp_grenade" && s.kind==="modifier_tinker_warp_grenade" && s.from===2323.367);
   assert.ok(status);
   const interval={"from":2323.367,"end":2326.367,"target":3,"expectedEnd":2326.367,"kind":"modifier_tinker_warp_grenade","skill":"tinker_warp_grenade","mask":15,"flags":0,"removed":2326.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_warp_grenade","skill":"tinker_warp_grenade","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
