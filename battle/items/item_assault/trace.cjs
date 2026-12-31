// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_assault','badges',{"at":2739734,"views":[[2739733,0,0,0],[2739734,1,0,0],[2749532,0,0,0],[2749533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_assault_negative_armor");
   const status=statuses[0].find(s=>s.skill==="item_assault" && s.kind==="modifier_item_assault_negative_armor" && s.from===2739.734 && s.auraSerial===104577);
   assert.ok(status);
   const interval={"from":2739.734,"end":2749.533,"target":0,"expectedEnd":2740.234,"kind":"modifier_item_assault_negative_armor","skill":"item_assault","mask":15,"flags":8,"removed":2749.533,"auraSerial":104577};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_assault_negative_armor","skill":"item_assault","rank":5,"benefit":null};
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
