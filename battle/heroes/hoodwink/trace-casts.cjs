// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['hoodwink_acorn_shot','casts',{"at":107100,"views":[[107099,0,0,0],[107100,1,1,1],[107859,1,1,1],[107860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="hoodwink_acorn_shot" && r.cast===58 && r.actor===6);
   const expected={"key":"hoodwink_acorn_shot","item":false,"actor":6,"point":[21548,12697],"aim":[21166,12541],"origin":[21548,12697],"at":107100,"cast":58,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21549,12697]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_bushwhack','casts',{"at":104233,"views":[[104232,0,0,0],[104233,1,1,1],[104992,1,1,1],[104993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="hoodwink_bushwhack" && r.cast===55 && r.actor===6);
   const expected={"key":"hoodwink_bushwhack","item":false,"actor":6,"point":[21741,12890],"aim":null,"origin":[21741,12890],"at":104233,"cast":55,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21742,12890]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_sharpshooter','casts',{"at":582067,"views":[[582066,0,0,0],[582067,1,1,1],[582826,1,1,1],[582827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="hoodwink_sharpshooter" && r.cast===434 && r.actor===6);
   const expected={"key":"hoodwink_sharpshooter","item":false,"actor":6,"point":[22045,13108],"aim":null,"origin":[22045,13108],"at":582067,"cast":434,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22046,13108]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
