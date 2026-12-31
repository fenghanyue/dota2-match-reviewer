// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['roshan_bash','badges',{"at":2601133,"views":[[2601132,0,0,0],[2601133,1,0,0],[2602799,1,0,0],[2602800,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_bashed");
   const status=statuses[4].find(s=>s.skill==="roshan_bash" && s.kind==="modifier_bashed" && s.from===2601.133);
   assert.ok(status);
   const interval={"from":2601.133,"end":2602.8,"target":4,"expectedEnd":2602.783,"kind":"modifier_bashed","skill":"roshan_bash","mask":5,"flags":0,"removed":2602.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bashed","skill":"roshan_bash","rank":1,"benefit":false};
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
