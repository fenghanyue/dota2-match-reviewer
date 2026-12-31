// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['bex_cosmic_horrors','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bex_cosmic_horrors" && r.cast===11 && r.actor===4);
   const expected={"key":"bex_cosmic_horrors","item":false,"actor":4,"point":[9654,21147],"aim":null,"origin":[9654,21147],"at":39300,"cast":11,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(39300);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9655,21147]}),assert.AssertionError);
   const views=[[39299,0,0,0],[39300,1,1,1],[40059,1,1,1],[40060,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_eldritch_grasp','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bex_eldritch_grasp" && r.cast===2411 && r.actor===4);
   const expected={"key":"bex_eldritch_grasp","item":false,"actor":4,"point":[17047,17417],"aim":null,"origin":[17047,17417],"at":824567,"cast":2411,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(824567);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17048,17417]}),assert.AssertionError);
   const views=[[824566,0,0,0],[824567,1,1,1],[825326,1,1,1],[825327,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_shriek','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bex_shriek" && r.cast===94 && r.actor===4);
   const expected={"key":"bex_shriek","item":false,"actor":4,"point":[10405,21518],"aim":null,"origin":[10405,21518],"at":90500,"cast":94,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(90500);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10406,21518]}),assert.AssertionError);
   const views=[[90499,0,0,0],[90500,1,1,1],[91259,1,1,1],[91260,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
