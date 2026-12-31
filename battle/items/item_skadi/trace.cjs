// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_skadi','badges',{"at":2137900,"views":[[2137899,0,0,0],[2137900,1,1,1],[2140899,1,1,1],[2140900,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_skadi_slow");
   const status=statuses[0].find(s=>s.skill==="item_skadi" && s.kind==="modifier_item_skadi_slow" && s.from===2137.9);
   assert.ok(status);
   const interval={"from":2137.9,"end":2140.9,"target":0,"expectedEnd":2140.9,"kind":"modifier_item_skadi_slow","skill":"item_skadi","mask":15,"flags":0,"removed":2140.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_skadi_slow","skill":"item_skadi","rank":5,"benefit":null};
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
