// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['morphling_adaptive_strike_agi','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.cast===559 && r.handle===1073747011);
   const expected={"key":"morphling_adaptive_strike_agi","actor":3,"target":8,"attack":false,"head":[22713.676691729324,12928.977443609023],"tail":[22596.13432835821,13099.194029850747],"cast":559,"handle":1073747011,"from":648933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(649233);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073747012}),assert.AssertionError);
   const views=[[648932,0,0,0],[648933,1,0,0],[649233,1,0,0],[649532,1,0,0],[649533,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="morphling_waveform" && r.cast===341 && r.handle===3084);
   const expected={"key":"morphling_waveform","actor":3,"target":-1,"attack":false,"head":[21649.962794750998,12193.734370099999],"tail":[21635.715735471,11894.0728421],"cast":341,"handle":3084,"from":439400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(439733);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:3085}),assert.AssertionError);
   const views=[[439399,0,0,0],[439400,1,0,0],[439733,1,0,0],[440066,1,0,0],[440067,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
