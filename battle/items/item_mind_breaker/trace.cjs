// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_mind_breaker','badges',{"at":3642034,"views":[[3642033,0,0,0],[3642034,1,1,1],[3644433,1,1,1],[3644434,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_silence");
   const status=statuses[1].find(s=>s.skill==="item_mind_breaker" && s.kind==="modifier_silence" && s.from===3642.034);
   assert.ok(status);
   const interval={"from":3642.034,"end":3644.434,"target":1,"expectedEnd":3644.434,"kind":"modifier_silence","skill":"item_mind_breaker","mask":15,"flags":4,"removed":3644.434};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_silence","skill":"item_mind_breaker","rank":2,"benefit":false};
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
