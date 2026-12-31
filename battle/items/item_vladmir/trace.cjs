// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_vladmir','badges',{"at":843633,"views":[[843632,0,0,0],[843633,1,1,0],[860299,1,1,0],[860300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_vladmir_aura");
   const status=statuses[0].find(s=>s.skill==="item_vladmir" && s.kind==="modifier_item_vladmir_aura" && s.from===843.633 && s.auraSerial===25062);
   assert.ok(status);
   const interval={"from":843.633,"end":860.3,"target":0,"expectedEnd":844.133,"kind":"modifier_item_vladmir_aura","skill":"item_vladmir","mask":15,"flags":8,"removed":860.3,"auraSerial":25062};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_vladmir_aura","skill":"item_vladmir","rank":5,"benefit":true};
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
