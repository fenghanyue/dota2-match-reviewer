// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189874':[
  ['alpha_wolf_command_aura','badges',{"at":399100,"views":[[399099,0,0,0],[399100,1,0,0],[406599,1,0,0],[406600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_alpha_wolf_command_aura_bonus");
   const status=statuses[0].find(s=>s.skill==="alpha_wolf_command_aura" && s.kind==="modifier_alpha_wolf_command_aura_bonus" && s.from===399.1 && s.auraSerial===11293);
   assert.ok(status);
   const interval={"from":399.1,"end":406.6,"target":0,"expectedEnd":399.6,"kind":"modifier_alpha_wolf_command_aura_bonus","skill":"alpha_wolf_command_aura","mask":15,"flags":8,"removed":406.6,"auraSerial":11293};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_alpha_wolf_command_aura_bonus","skill":"alpha_wolf_command_aura","rank":5,"benefit":true};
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
