// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_buckler','badges',{"at":2797300,"views":[[2797299,0,0,0],[2797300,1,1,0],[2799866,1,1,0],[2799867,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_buckler_effect");
   const status=statuses[1].find(s=>s.skill==="item_buckler" && s.kind==="modifier_item_buckler_effect" && s.from===2797.3 && s.auraSerial===109298);
   assert.ok(status);
   const interval={"from":2797.3,"end":2799.867,"target":1,"expectedEnd":2797.8,"kind":"modifier_item_buckler_effect","skill":"item_buckler","mask":5,"flags":8,"removed":2799.867,"auraSerial":109298};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_buckler_effect","skill":"item_buckler","rank":5,"benefit":null};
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
