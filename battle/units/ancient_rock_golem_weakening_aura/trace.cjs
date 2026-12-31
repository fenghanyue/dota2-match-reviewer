// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['ancient_rock_golem_weakening_aura','badges',{"at":2139067,"views":[[2139066,0,0,0],[2139067,1,0,0],[2143599,1,0,0],[2143600,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_ancient_rock_golem_weakening");
   const status=statuses[2].find(s=>s.skill==="ancient_rock_golem_weakening_aura" && s.kind==="modifier_ancient_rock_golem_weakening" && s.from===2139.067 && s.auraSerial===125821);
   assert.ok(status);
   const interval={"from":2139.067,"end":2143.6,"target":2,"expectedEnd":2139.567,"kind":"modifier_ancient_rock_golem_weakening","skill":"ancient_rock_golem_weakening_aura","mask":5,"flags":8,"removed":2143.6,"auraSerial":125821};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ancient_rock_golem_weakening","skill":"ancient_rock_golem_weakening_aura","rank":5,"benefit":null};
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
