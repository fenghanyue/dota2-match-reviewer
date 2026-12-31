// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['tinker_keen_teleport','channels',{"at":390633,"views":[[389132,0,0,0],[389133,1,1,1],[390633,1,1,1],[392132,1,1,1],[392133,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="tinker_keen_teleport" && r.cast===347);
   const expected={"key":"tinker_keen_teleport","actor":3,"cast":347,"dest":[9458,9976],"elapsed":1500,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1501}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_rearm','channels',{"at":380483,"views":[[379099,0,0,0],[379100,1,1,1],[380483,1,1,1],[381866,1,1,1],[381867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="tinker_rearm" && r.cast===329);
   const expected={"key":"tinker_rearm","actor":3,"cast":329,"dest":null,"elapsed":1383,"normal":2750};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1384}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
