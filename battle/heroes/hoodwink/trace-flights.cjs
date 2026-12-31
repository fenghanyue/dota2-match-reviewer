// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['hoodwink_acorn_shot','flights',{"at":188217,"views":[[188066,0,0,0],[188067,1,0,0],[188217,1,0,0],[188366,1,0,0],[188367,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="hoodwink_acorn_shot" && r.cast===166 && r.handle===1073742978);
   const expected={"key":"hoodwink_acorn_shot","actor":1,"target":5,"attack":false,"head":[24285.27067669173,11169.015037593985],"tail":[24401,10925],"cast":166,"handle":1073742978,"from":188067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742979}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_bushwhack','flights',{"at":134566,"views":[[134399,0,0,0],[134400,1,0,0],[134566,1,0,0],[134732,1,0,0],[134733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="hoodwink_bushwhack" && r.cast===94 && r.handle===586);
   const expected={"key":"hoodwink_bushwhack","actor":1,"target":-1,"attack":false,"head":[21095.4546674,11300.692019260001],"tail":[20897.006,11317.977],"cast":94,"handle":586,"from":134400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:587}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_sharpshooter','flights',{"at":867500,"views":[[867066,0,0,0],[867067,1,0,0],[867500,1,0,0],[867932,1,0,0],[867933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="hoodwink_sharpshooter" && r.cast===-1 && r.handle===5781);
   const expected={"key":"hoodwink_sharpshooter","actor":1,"target":-1,"attack":false,"head":[21047.4595143,10124.9415818],"tail":[21450.4946103,9783.845277800001],"cast":-1,"handle":5781,"from":867067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:5782}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
