// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_ceremonial_robe','badges',{"at":2669267,"views":[[2669266,0,0,0],[2669267,1,1,1],[2669766,1,1,1],[2669767,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_ceremonial_robe_aura");
   const status=statuses[2].find(s=>s.skill==="item_ceremonial_robe" && s.kind==="modifier_ceremonial_robe_aura" && s.from===2669.267);
   assert.ok(status);
   const interval={"from":2669.267,"end":2669.767,"target":2,"expectedEnd":2669.767,"kind":"modifier_ceremonial_robe_aura","skill":"item_ceremonial_robe","mask":15,"flags":8,"removed":2671.234};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ceremonial_robe_aura","skill":"item_ceremonial_robe","rank":5,"benefit":false};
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
