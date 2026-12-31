// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['broodmother_spiders_milk','innates',{"at":40600,"views":[[40599,1,0,1],[40600,1,0,1],[42732,1,0,1],[42733,0,0,0]],"slot":8},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(8,ms/1000,side).filter(r=>r.key==="broodmother_spiders_milk");
   const expected={"key":"broodmother_spiders_milk"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":1265,"at":40.6,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
