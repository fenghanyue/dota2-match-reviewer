// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9170099890':[
  ['furbolg_enrage_attack_speed','badges',{"at":2041800,"views":[[2041799,0,0,0],[2041800,1,0,0],[2046799,1,0,0],[2046800,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_furbolg_enrage_attack_speed");
   const status=statuses[6].find(s=>s.skill==="furbolg_enrage_attack_speed" && s.kind==="modifier_furbolg_enrage_attack_speed" && s.from===2041.8);
   assert.ok(status);
   const interval={"from":2041.8,"end":2046.8,"target":6,"expectedEnd":2046.8,"kind":"modifier_furbolg_enrage_attack_speed","skill":"furbolg_enrage_attack_speed","mask":15,"flags":0,"removed":2046.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_furbolg_enrage_attack_speed","skill":"furbolg_enrage_attack_speed","rank":5,"benefit":null};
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
