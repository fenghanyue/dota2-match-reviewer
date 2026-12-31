// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['morphling_adaptive_strike_agi','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.cast===559 && r.actor===8);
   const expected={"key":"morphling_adaptive_strike_agi","cast":559,"origin":[22728,12911],"dest":[22898,12653],"actor":8,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(649600);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[22729,12911]}),assert.AssertionError);
   const views=[[649132,0,0,0],[649133,1,1,1],[649599,1,1,1],[649600,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="morphling_waveform" && r.cast===341 && r.actor===3);
   const expected={"key":"morphling_waveform","cast":341,"origin":[21630,11778],"dest":[21674,12595],"actor":3,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(440133);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[21631,11778]}),assert.AssertionError);
   const views=[[439399,0,0,0],[439400,1,1,0],[440132,1,1,0],[440133,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
