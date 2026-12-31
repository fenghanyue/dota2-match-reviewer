// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_basher','badges',{"at":1709167,"views":[[1709166,0,0,0],[1709167,1,1,1],[1709832,1,1,1],[1709833,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bashed");
   const status=statuses[5].find(s=>s.skill==="item_basher" && s.kind==="modifier_bashed" && s.from===1709.167);
   assert.ok(status);
   const interval={"from":1709.167,"end":1709.833,"target":5,"expectedEnd":1710.367,"kind":"modifier_bashed","skill":"item_basher","mask":15,"flags":0,"removed":1709.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bashed","skill":"item_basher","rank":1,"benefit":false};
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
