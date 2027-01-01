// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9170099890':[
  ['frostbitten_golem_time_warp_aura','badges',{"at":1786633,"views":[[1786632,0,0,0],[1786633,1,0,0],[1802832,1,0,0],[1802833,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_frostbitten_golem_time_warp_aura_bonus");
   const status=statuses[5].find(s=>s.skill==="frostbitten_golem_time_warp_aura" && s.kind==="modifier_frostbitten_golem_time_warp_aura_bonus" && s.from===1786.633 && s.auraSerial===61932);
   assert.ok(status);
   const interval={"from":1786.633,"end":1802.833,"target":5,"expectedEnd":1787.133,"kind":"modifier_frostbitten_golem_time_warp_aura_bonus","skill":"frostbitten_golem_time_warp_aura","mask":10,"flags":8,"removed":1802.833,"auraSerial":61932};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_frostbitten_golem_time_warp_aura_bonus","skill":"frostbitten_golem_time_warp_aura","rank":5,"benefit":null};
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
