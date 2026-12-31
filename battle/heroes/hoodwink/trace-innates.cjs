// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['hoodwink_mistwoods_wayfarer','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="hoodwink_mistwoods_wayfarer");
   const expected={"key":"hoodwink_mistwoods_wayfarer"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(4267);
   assert.ok(innate);
   verify(innate);
   const first={"serial":275,"at":4.267,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[4266,1,1,0],[4267,1,1,0],[4532,1,1,0],[4533,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
