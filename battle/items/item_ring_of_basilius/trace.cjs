// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_ring_of_basilius','badges',{"at":412500,"views":[[412499,0,0,0],[412500,1,0,1],[417266,1,0,1],[417267,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_ring_of_basilius_effect");
   const status=statuses[5].find(s=>s.skill==="item_ring_of_basilius" && s.kind==="modifier_item_ring_of_basilius_effect" && s.from===412.5);
   assert.ok(status);
   const interval={"from":412.5,"end":417.267,"target":5,"expectedEnd":413,"kind":"modifier_item_ring_of_basilius_effect","skill":"item_ring_of_basilius","mask":15,"flags":8,"removed":417.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_ring_of_basilius_effect","skill":"item_ring_of_basilius","rank":5,"benefit":true};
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
