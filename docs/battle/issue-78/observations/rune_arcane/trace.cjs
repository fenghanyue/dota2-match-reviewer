// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['rune_arcane','badges',{"at":1124600,"views":[[1124599,0,0,0],[1124600,1,1,0],[1174599,1,1,0],[1174600,0,0,0]],"slot":3,"intervalSkill":null},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_rune_arcane");
   const status=statuses[3].find(s=>s.skill===null && s.kind==="modifier_rune_arcane" && s.from===1124.6);
   assert.ok(status);
   const interval={"from":1124.6,"end":1174.6,"target":3,"expectedEnd":1174.6,"kind":"modifier_rune_arcane","skill":null,"mask":5,"flags":0,"removed":1174.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_rune_arcane","skill":null,"rank":5,"benefit":true};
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
