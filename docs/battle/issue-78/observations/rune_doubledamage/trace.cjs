// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['rune_doubledamage','badges',{"at":1818267,"views":[[1818266,0,0,0],[1818267,1,1,1],[1849166,1,1,1],[1849167,0,0,0]],"slot":2,"intervalSkill":null},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_rune_doubledamage");
   const status=statuses[2].find(s=>s.skill===null && s.kind==="modifier_rune_doubledamage" && s.from===1818.267);
   assert.ok(status);
   const interval={"from":1818.267,"end":1849.167,"target":2,"expectedEnd":1863.267,"kind":"modifier_rune_doubledamage","skill":null,"mask":15,"flags":0,"removed":1849.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_rune_doubledamage","skill":null,"rank":5,"benefit":true};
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
