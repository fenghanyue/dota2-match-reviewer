// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['monkey_king_boundless_strike','badges',{"at":1683167,"views":[[1683166,0,0,0],[1683167,1,1,1],[1684666,1,1,1],[1684667,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_monkey_king_boundless_strike_stun");
   const status=statuses[0].find(s=>s.skill==="monkey_king_boundless_strike" && s.kind==="modifier_monkey_king_boundless_strike_stun" && s.from===1683.167);
   assert.ok(status);
   const interval={"from":1683.167,"end":1684.667,"target":0,"expectedEnd":1684.667,"kind":"modifier_monkey_king_boundless_strike_stun","skill":"monkey_king_boundless_strike","mask":15,"flags":0,"removed":1684.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_monkey_king_boundless_strike_stun","skill":"monkey_king_boundless_strike","rank":1,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_jingu_mastery','badges',{"at":1683167,"views":[[1683166,0,0,0],[1683167,1,1,1],[1693166,1,1,1],[1693167,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_monkey_king_quadruple_tap_counter");
   const status=statuses[0].find(s=>s.skill==="monkey_king_jingu_mastery" && s.kind==="modifier_monkey_king_quadruple_tap_counter" && s.from===1683.167);
   assert.ok(status);
   const interval={"from":1683.167,"end":1693.167,"target":0,"expectedEnd":1693.167,"kind":"modifier_monkey_king_quadruple_tap_counter","skill":"monkey_king_jingu_mastery","mask":15,"flags":0,"removed":1693.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_monkey_king_quadruple_tap_counter","skill":"monkey_king_jingu_mastery","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_mischief','badges',{"at":1213833,"views":[[1213832,0,0,0],[1213833,1,1,1],[1213999,1,1,1],[1214000,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_monkey_king_transform");
   const status=statuses[2].find(s=>s.skill==="monkey_king_mischief" && s.kind==="modifier_monkey_king_transform" && s.from===1213.833);
   assert.ok(status);
   const interval={"from":1213.833,"end":1214,"target":2,"expectedEnd":null,"kind":"modifier_monkey_king_transform","skill":"monkey_king_mischief","mask":15,"flags":0,"removed":1214};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_monkey_king_transform","skill":"monkey_king_mischief","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_primal_spring','badges',{"at":1815567,"views":[[1815566,0,0,0],[1815567,1,1,1],[1817299,1,1,1],[1817300,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_monkey_king_spring_slow");
   const status=statuses[2].find(s=>s.skill==="monkey_king_primal_spring" && s.kind==="modifier_monkey_king_spring_slow" && s.from===1815.567);
   assert.ok(status);
   const interval={"from":1815.567,"end":1817.3,"target":2,"expectedEnd":1819.567,"kind":"modifier_monkey_king_spring_slow","skill":"monkey_king_primal_spring","mask":15,"flags":0,"removed":1817.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_monkey_king_spring_slow","skill":"monkey_king_primal_spring","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_wukongs_command','badges',{"at":376800,"views":[[376799,0,0,0],[376800,1,1,1],[380599,1,1,1],[380600,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_monkey_king_fur_army_bonus_damage");
   const status=statuses[2].find(s=>s.skill==="monkey_king_wukongs_command" && s.kind==="modifier_monkey_king_fur_army_bonus_damage" && s.from===376.8);
   assert.ok(status);
   const interval={"from":376.8,"end":380.6,"target":2,"expectedEnd":null,"kind":"modifier_monkey_king_fur_army_bonus_damage","skill":"monkey_king_wukongs_command","mask":15,"flags":0,"removed":380.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_monkey_king_fur_army_bonus_damage","skill":"monkey_king_wukongs_command","rank":5,"benefit":null};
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
