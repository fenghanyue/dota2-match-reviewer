// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['kobold_taskmaster_speed_aura','badges',{"at":602800,"views":[[602799,0,0,0],[602800,1,1,1],[604566,1,1,1],[604567,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_kobold_taskmaster_speed_aura_bonus");
   const status=statuses[0].find(s=>s.skill==="kobold_taskmaster_speed_aura" && s.kind==="modifier_kobold_taskmaster_speed_aura_bonus" && s.from===602.8 && s.auraSerial===17221);
   assert.ok(status);
   const interval={"from":602.8,"end":604.567,"target":0,"expectedEnd":603.3,"kind":"modifier_kobold_taskmaster_speed_aura_bonus","skill":"kobold_taskmaster_speed_aura","mask":15,"flags":8,"removed":604.567,"auraSerial":17221};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kobold_taskmaster_speed_aura_bonus","skill":"kobold_taskmaster_speed_aura","rank":5,"benefit":true};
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
