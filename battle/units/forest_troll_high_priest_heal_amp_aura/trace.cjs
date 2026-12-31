// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166749868':[
  ['forest_troll_high_priest_heal_amp_aura','badges',{"at":116700,"views":[[116699,0,0,0],[116700,1,0,1],[129632,1,0,1],[129633,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_forest_troll_high_priest_heal_amp_bonus");
   const status=statuses[5].find(s=>s.skill==="forest_troll_high_priest_heal_amp_aura" && s.kind==="modifier_forest_troll_high_priest_heal_amp_bonus" && s.from===116.7 && s.auraSerial===3329);
   assert.ok(status);
   const interval={"from":116.7,"end":129.633,"target":5,"expectedEnd":117.2,"kind":"modifier_forest_troll_high_priest_heal_amp_bonus","skill":"forest_troll_high_priest_heal_amp_aura","mask":15,"flags":8,"removed":129.633,"auraSerial":3329};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_forest_troll_high_priest_heal_amp_bonus","skill":"forest_troll_high_priest_heal_amp_aura","rank":5,"benefit":null};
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
