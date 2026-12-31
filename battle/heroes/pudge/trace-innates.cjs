// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_innate_graft_flesh','innates',{"at":98800,"views":[[98799,1,0,1],[98800,1,0,1],[105399,1,0,1],[105400,1,0,1]],"slot":7},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(7,ms/1000,side).filter(r=>r.key==="pudge_innate_graft_flesh");
   const expected={"key":"pudge_innate_graft_flesh"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":363,"at":98.8,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
