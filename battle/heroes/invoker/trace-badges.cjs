// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['forged_spirit_melting_strike','badges',{"at":564867,"views":[[564866,0,0,0],[564867,1,0,0],[569866,1,0,0],[569867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_forged_spirit_melting_strike_debuff");
   const status=statuses[5].find(s=>s.skill==="forged_spirit_melting_strike" && s.kind==="modifier_forged_spirit_melting_strike_debuff" && s.from===564.867);
   assert.ok(status);
   const interval={"from":564.867,"end":569.867,"target":5,"expectedEnd":569.867,"kind":"modifier_forged_spirit_melting_strike_debuff","skill":"forged_spirit_melting_strike","mask":15,"flags":0,"removed":569.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_forged_spirit_melting_strike_debuff","skill":"forged_spirit_melting_strike","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_alacrity','badges',{"at":1776767,"views":[[1776766,0,0,0],[1776767,1,1,1],[1785766,1,1,0],[1785767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_alacrity");
   const status=statuses[0].find(s=>s.skill==="invoker_alacrity" && s.kind==="modifier_invoker_alacrity" && s.from===1776.767);
   assert.ok(status);
   const interval={"from":1776.767,"end":1785.767,"target":0,"expectedEnd":1785.767,"kind":"modifier_invoker_alacrity","skill":"invoker_alacrity","mask":15,"flags":0,"removed":1785.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_alacrity","skill":"invoker_alacrity","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_ghost_walk','badges',{"at":1043400,"views":[[1043399,0,0,0],[1043400,1,1,0],[1046699,1,1,0],[1046700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_ghost_walk_self");
   const status=statuses[0].find(s=>s.skill==="invoker_ghost_walk" && s.kind==="modifier_invoker_ghost_walk_self" && s.from===1043.4);
   assert.ok(status);
   const interval={"from":1043.4,"end":1046.7,"target":0,"expectedEnd":null,"kind":"modifier_invoker_ghost_walk_self","skill":"invoker_ghost_walk","mask":15,"flags":0,"removed":1046.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_ghost_walk_self","skill":"invoker_ghost_walk","rank":4,"benefit":true,"detail":"ghost-walk"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_ice_wall','badges',{"at":2493400,"views":[[2493399,0,0,0],[2493400,1,1,1],[2493433,1,1,1],[2493434,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_invoker_ice_wall_slow_debuff");
   const status=statuses[5].find(s=>s.skill==="invoker_ice_wall" && s.kind==="modifier_invoker_ice_wall_slow_debuff" && s.from===2493.4);
   assert.ok(status);
   const interval={"from":2493.4,"end":2493.434,"target":5,"expectedEnd":2495.4,"kind":"modifier_invoker_ice_wall_slow_debuff","skill":"invoker_ice_wall","mask":15,"flags":0,"removed":2493.434};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_ice_wall_slow_debuff","skill":"invoker_ice_wall","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_quas','badges',{"at":46600,"views":[[46599,0,0,0],[46600,1,1,0],[47399,1,1,0],[47400,1,1,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_quas_instance");
   const status=statuses[0].find(s=>s.skill==="invoker_quas" && s.kind==="modifier_invoker_quas_instance" && s.from===46.6);
   assert.ok(status);
   const interval={"from":46.6,"end":47.4,"target":0,"expectedEnd":null,"kind":"modifier_invoker_quas_instance","skill":"invoker_quas","mask":5,"flags":0,"removed":47.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_quas_instance","skill":"invoker_quas","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_wex','badges',{"at":371167,"views":[[371166,0,0,0],[371167,1,1,1],[389599,1,1,1],[389600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_wex_instance");
   const status=statuses[0].find(s=>s.skill==="invoker_wex" && s.kind==="modifier_invoker_wex_instance" && s.from===371.167);
   assert.ok(status);
   const interval={"from":371.167,"end":389.6,"target":0,"expectedEnd":null,"kind":"modifier_invoker_wex_instance","skill":"invoker_wex","mask":15,"flags":0,"removed":389.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_wex_instance","skill":"invoker_wex","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165249190':[
  ['invoker_emp','badges',{"at":1855233,"views":[[1855232,0,0,0],[1855233,1,1,1],[1855966,1,1,1],[1855967,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_emp_pull");
   const status=statuses[0].find(s=>s.skill==="invoker_emp" && s.kind==="modifier_invoker_emp_pull" && s.from===1855.233 && s.auraSerial===77047);
   assert.ok(status);
   const interval={"from":1855.233,"end":1855.967,"target":0,"expectedEnd":1855.283,"kind":"modifier_invoker_emp_pull","skill":"invoker_emp","mask":15,"flags":8,"removed":1855.967,"auraSerial":77047};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_emp_pull","skill":"invoker_emp","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['invoker_chaos_meteor','badges',{"at":2169467,"views":[[2169466,0,0,0],[2169467,1,1,1],[2169966,1,1,1],[2169967,1,1,1]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_chaos_meteor_burn");
   const status=statuses[0].find(s=>s.skill==="invoker_chaos_meteor" && s.kind==="modifier_invoker_chaos_meteor_burn" && s.from===2169.467);
   assert.ok(status);
   const interval={"from":2169.467,"end":2169.967,"target":0,"expectedEnd":2172.467,"kind":"modifier_invoker_chaos_meteor_burn","skill":"invoker_chaos_meteor","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_chaos_meteor_burn","skill":"invoker_chaos_meteor","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_cold_snap','badges',{"at":719400,"views":[[719399,0,0,0],[719400,1,1,1],[723599,1,1,1],[723600,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_invoker_cold_snap");
   const status=statuses[1].find(s=>s.skill==="invoker_cold_snap" && s.kind==="modifier_invoker_cold_snap" && s.from===719.4);
   assert.ok(status);
   const interval={"from":719.4,"end":723.6,"target":1,"expectedEnd":723.6,"kind":"modifier_invoker_cold_snap","skill":"invoker_cold_snap","mask":15,"flags":0,"removed":723.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_cold_snap","skill":"invoker_cold_snap","rank":5,"benefit":false,"detail":"cold-snap"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_deafening_blast','badges',{"at":2169767,"views":[[2169766,0,0,0],[2169767,1,1,1],[2170466,1,1,1],[2170467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_deafening_blast_disarm");
   const status=statuses[0].find(s=>s.skill==="invoker_deafening_blast" && s.kind==="modifier_invoker_deafening_blast_disarm" && s.from===2169.767);
   assert.ok(status);
   const interval={"from":2169.767,"end":2170.467,"target":0,"expectedEnd":2173.233,"kind":"modifier_invoker_deafening_blast_disarm","skill":"invoker_deafening_blast","mask":15,"flags":0,"removed":2170.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_deafening_blast_disarm","skill":"invoker_deafening_blast","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_exort','badges',{"at":51233,"views":[[51232,0,0,0],[51233,1,1,1],[51699,3,3,3],[51700,3,3,3]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_invoker_exort_instance");
   const status=statuses[7].find(s=>s.skill==="invoker_exort" && s.kind==="modifier_invoker_exort_instance" && s.from===51.233);
   assert.ok(status);
   const interval={"from":51.233,"end":51.7,"target":7,"expectedEnd":null,"kind":"modifier_invoker_exort_instance","skill":"invoker_exort","mask":15,"flags":0,"removed":51.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_exort_instance","skill":"invoker_exort","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_tornado','badges',{"at":1865067,"views":[[1865066,0,0,0],[1865067,1,1,1],[1866899,1,1,1],[1866900,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_invoker_tornado");
   const status=statuses[0].find(s=>s.skill==="invoker_tornado" && s.kind==="modifier_invoker_tornado" && s.from===1865.067);
   assert.ok(status);
   const interval={"from":1865.067,"end":1866.9,"target":0,"expectedEnd":1866.867,"kind":"modifier_invoker_tornado","skill":"invoker_tornado","mask":15,"flags":16,"removed":1866.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_invoker_tornado","skill":"invoker_tornado","rank":1,"benefit":false};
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
