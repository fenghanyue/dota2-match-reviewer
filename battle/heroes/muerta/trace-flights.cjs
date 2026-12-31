// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['muerta_dead_shot','flights',{"at":56533,"views":[[56466,0,0,0],[56467,1,0,0],[56533,1,0,0],[56599,1,0,0],[56600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="muerta_dead_shot" && r.cast===33 && r.handle===200);
   const expected={"key":"muerta_dead_shot","actor":7,"target":-1,"attack":false,"head":[9879.392464,20795.0383206],"tail":[9962.44,20897.64],"cast":33,"handle":200,"from":56467,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:201}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['muerta_spectral_slug','flights',{"at":2033683,"views":[[2033566,0,0,0],[2033567,1,0,0],[2033683,1,0,0],[2033799,1,0,0],[2033800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="muerta_spectral_slug" && r.cast===1609 && r.handle===1073756816);
   const expected={"key":"muerta_spectral_slug","actor":6,"target":1,"attack":false,"head":[11954.947368421053,14882.624060150376],"tail":[11668,14921],"cast":1609,"handle":1073756816,"from":2033567,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073756817}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
