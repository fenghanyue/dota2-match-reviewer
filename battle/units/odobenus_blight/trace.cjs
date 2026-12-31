// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['odobenus_blight','badges',{"at":2236267,"views":[[2236266,0,0,0],[2236267,1,0,0],[2240266,1,0,0],[2240267,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_odobenus_blight_debuff");
   const status=statuses[3].find(s=>s.skill==="odobenus_blight" && s.kind==="modifier_odobenus_blight_debuff" && s.from===2236.267);
   assert.ok(status);
   const interval={"from":2236.267,"end":2240.267,"target":3,"expectedEnd":2240.267,"kind":"modifier_odobenus_blight_debuff","skill":"odobenus_blight","mask":5,"flags":0,"removed":2240.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_odobenus_blight_debuff","skill":"odobenus_blight","rank":5,"benefit":false};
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
