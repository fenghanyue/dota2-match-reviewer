// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['hoodwink_acorn_shot','hits',{"at":107267,"views":[[107266,0,0,0],[107267,1,1,1],[107626,1,1,1],[107627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="hoodwink_acorn_shot" && r.at===107267 && r.actor===6 && r.target===0);
   const expected={"key":"hoodwink_acorn_shot","actor":6,"at":107267,"target":0,"point":[21165,12485],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21166,12485]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_bushwhack','hits',{"at":104933,"views":[[104932,0,0,0],[104933,1,1,1],[105292,1,1,1],[105293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="hoodwink_bushwhack" && r.at===104933 && r.actor===6 && r.target===0);
   const expected={"key":"hoodwink_bushwhack","actor":6,"at":104933,"target":0,"point":[21326,12688],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21327,12688]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_sharpshooter','hits',{"at":584133,"views":[[584132,0,0,0],[584133,1,0,1],[584492,1,0,1],[584493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="hoodwink_sharpshooter" && r.at===584133 && r.actor===6 && r.target===2);
   const expected={"key":"hoodwink_sharpshooter","actor":6,"at":584133,"target":2,"point":[21459,12575],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21460,12575]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
