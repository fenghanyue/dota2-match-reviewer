// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['black_drake_magic_amplification_aura','badges',{"at":1784200,"views":[[1784199,0,0,0],[1784200,1,0,0],[1790366,1,0,0],[1790367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_black_drake_magic_amplification");
   const status=statuses[0].find(s=>s.skill==="black_drake_magic_amplification_aura" && s.kind==="modifier_black_drake_magic_amplification" && s.from===1784.2 && s.auraSerial===104421);
   assert.ok(status);
   const interval={"from":1784.2,"end":1790.367,"target":0,"expectedEnd":1784.7,"kind":"modifier_black_drake_magic_amplification","skill":"black_drake_magic_amplification_aura","mask":5,"flags":8,"removed":1790.367,"auraSerial":104421};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_black_drake_magic_amplification","skill":"black_drake_magic_amplification_aura","rank":5,"benefit":null};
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
