// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_desolator','badges',{"at":2312367,"views":[[2312366,0,0,0],[2312367,1,1,1],[2319366,1,1,0],[2319367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_desolator_buff");
   const status=statuses[0].find(s=>s.skill==="item_desolator" && s.kind==="modifier_desolator_buff" && s.from===2312.367);
   assert.ok(status);
   const interval={"from":2312.367,"end":2319.367,"target":0,"expectedEnd":2319.367,"kind":"modifier_desolator_buff","skill":"item_desolator","mask":15,"flags":0,"removed":2319.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_desolator_buff","skill":"item_desolator","rank":5,"benefit":false};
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
