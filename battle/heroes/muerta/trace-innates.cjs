// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['muerta_supernatural','innates',{"at":654600,"views":[[654599,1,0,1],[654600,1,0,1],[780799,1,0,1],[780800,1,0,1]],"slot":7},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(7,ms/1000,side).filter(r=>r.key==="muerta_supernatural");
   const expected={"key":"muerta_supernatural"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":367,"at":654.6,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
