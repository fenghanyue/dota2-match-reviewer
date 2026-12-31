// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['bex_shriek','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="bex_shriek" && r.cast===94);
   const expected={"key":"bex_shriek","actor":4,"cast":94,"dest":null,"elapsed":2000,"normal":4000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(92500);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:2001}),assert.AssertionError);
   const views=[[90499,0,0,0],[90500,1,1,1],[92500,1,1,1],[94499,1,1,1],[94500,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
