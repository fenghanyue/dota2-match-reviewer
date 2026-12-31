// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['monkey_king_mischief','innates',{"at":1213800,"views":[[1213799,0,0,0],[1213800,1,1,0],[1213999,1,1,0],[1214000,0,0,0]],"slot":2},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(2,ms/1000,side).filter(r=>r.key==="monkey_king_mischief");
   const expected={"key":"monkey_king_mischief"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":39164,"at":1213.8,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
