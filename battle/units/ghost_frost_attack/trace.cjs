// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['ghost_frost_attack','badges',{"at":1237733,"views":[[1237732,0,0,0],[1237733,1,0,0],[1239232,1,0,0],[1239233,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_ghost_frost_attack_slow");
   const status=statuses[0].find(s=>s.skill==="ghost_frost_attack" && s.kind==="modifier_ghost_frost_attack_slow" && s.from===1237.733);
   assert.ok(status);
   const interval={"from":1237.733,"end":1239.233,"target":0,"expectedEnd":1239.233,"kind":"modifier_ghost_frost_attack_slow","skill":"ghost_frost_attack","mask":5,"flags":0,"removed":1240.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ghost_frost_attack_slow","skill":"ghost_frost_attack","rank":5,"benefit":false};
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
