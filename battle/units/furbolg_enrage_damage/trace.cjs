// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['furbolg_enrage_damage','badges',{"at":1130700,"views":[[1130699,0,0,0],[1130700,1,0,0],[1131332,1,0,0],[1131333,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_furbolg_enrage_damage");
   const status=statuses[3].find(s=>s.skill==="furbolg_enrage_damage" && s.kind==="modifier_furbolg_enrage_damage" && s.from===1130.7);
   assert.ok(status);
   const interval={"from":1130.7,"end":1131.333,"target":3,"expectedEnd":1135.7,"kind":"modifier_furbolg_enrage_damage","skill":"furbolg_enrage_damage","mask":15,"flags":0,"removed":1131.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_furbolg_enrage_damage","skill":"furbolg_enrage_damage","rank":5,"benefit":null};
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
