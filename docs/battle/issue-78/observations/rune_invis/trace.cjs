// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['rune_invis','badges',{"at":2597700,"views":[[2597699,0,0,0],[2597700,1,1,0],[2602233,1,1,0],[2602234,0,0,0]],"slot":3,"intervalSkill":null},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_rune_invis");
   const status=statuses[3].find(s=>s.skill===null && s.kind==="modifier_rune_invis" && s.from===2597.7);
   assert.ok(status);
   const interval={"from":2597.7,"end":2602.234,"target":3,"expectedEnd":2642.7,"kind":"modifier_rune_invis","skill":null,"mask":5,"flags":0,"removed":2602.234};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_rune_invis","skill":null,"rank":5,"benefit":true};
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
