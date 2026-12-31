// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['drow_ranger_trueshot','innates',{"at":73733,"views":[[73732,1,1,0],[73733,1,1,0],[151399,1,1,0],[151400,1,1,0]],"slot":1},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="drow_ranger_trueshot");
   const expected={"key":"drow_ranger_trueshot"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":274,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
