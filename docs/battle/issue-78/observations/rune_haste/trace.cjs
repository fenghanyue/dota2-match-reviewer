// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['rune_haste','badges',{"at":610800,"views":[[610799,0,0,0],[610800,1,0,1],[632799,1,0,1],[632800,0,0,0]],"slot":7,"intervalSkill":null},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_rune_haste");
   const status=statuses[7].find(s=>s.skill===null && s.kind==="modifier_rune_haste" && s.from===610.8);
   assert.ok(status);
   const interval={"from":610.8,"end":632.8,"target":7,"expectedEnd":632.8,"kind":"modifier_rune_haste","skill":null,"mask":10,"flags":0,"removed":632.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_rune_haste","skill":null,"rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,rank:6}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
