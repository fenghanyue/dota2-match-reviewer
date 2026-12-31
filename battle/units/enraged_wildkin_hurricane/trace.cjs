// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['enraged_wildkin_hurricane','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_enraged_wildkin_hurricane");
   const status=statuses[6].find(s=>s.skill==="enraged_wildkin_hurricane" && s.kind==="modifier_enraged_wildkin_hurricane" && s.from===1952.067);
   assert.ok(status);
   const interval={"from":1952.067,"end":1953.067,"target":6,"expectedEnd":1953.067,"kind":"modifier_enraged_wildkin_hurricane","skill":"enraged_wildkin_hurricane","mask":15,"flags":16};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_enraged_wildkin_hurricane","skill":"enraged_wildkin_hurricane","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1952067);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1952066,0,0,0],[1952067,1,0,0],[1953066,1,0,0],[1953067,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
