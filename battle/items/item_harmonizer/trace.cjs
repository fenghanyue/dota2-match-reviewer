// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_harmonizer','badges',{"at":2063734,"views":[[2063733,0,0,0],[2063734,1,0,1],[3389199,1,0,1],[3389200,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_item_harmonizer");
   const status=statuses[8].find(s=>s.skill==="item_harmonizer" && s.kind==="modifier_item_harmonizer" && s.from===2063.734);
   assert.ok(status);
   const interval={"from":2063.734,"end":3389.2,"target":8,"expectedEnd":null,"kind":"modifier_item_harmonizer","skill":"item_harmonizer","mask":10,"flags":0,"removed":3389.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_harmonizer","skill":"item_harmonizer","rank":5,"benefit":null};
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
