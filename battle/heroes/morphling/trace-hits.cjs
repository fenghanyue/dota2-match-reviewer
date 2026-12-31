// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['morphling_adaptive_strike_agi','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.at===549233 && r.actor===9 && r.target===4);
   const expected={"key":"morphling_adaptive_strike_agi","actor":9,"at":549233,"target":4,"point":[10167,19960],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(549233);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10168,19960]}),assert.AssertionError);
   const views=[[549232,0,0,0],[549233,1,1,1],[549592,1,1,1],[549593,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="morphling_waveform" && r.at===134600 && r.actor===9 && r.target===3);
   const expected={"key":"morphling_waveform","actor":9,"at":134600,"target":3,"point":[11029,20513],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(134600);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11030,20513]}),assert.AssertionError);
   const views=[[134599,0,0,0],[134600,1,1,1],[134959,1,1,1],[134960,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
