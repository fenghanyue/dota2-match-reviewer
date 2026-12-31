// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169723650':[
  ['item_aegis','badges',{"at":1953067,"views":[[1953066,0,0,0],[1953067,1,0,1],[1958066,1,0,1],[1958067,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_aegis_regen");
   const status=statuses[6].find(s=>s.skill==="item_aegis" && s.kind==="modifier_aegis_regen" && s.from===1953.067);
   assert.ok(status);
   const interval={"from":1953.067,"end":1958.067,"target":6,"expectedEnd":1958.067,"kind":"modifier_aegis_regen","skill":"item_aegis","mask":10,"flags":0,"removed":1958.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_aegis_regen","skill":"item_aegis","rank":5,"benefit":true};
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
