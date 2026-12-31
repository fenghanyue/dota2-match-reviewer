// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_idol_of_screeauk','badges',{"at":2084899,"views":[[2078399,0,0,0],[2078400,0,0,0],[2084899,1,1,1],[2084900,0,0,0]],"slot":9},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(9)||[]).filter(r=>r.key==="modifier_idol_of_screeauk");
   const status=statuses[9].find(s=>s.skill==="item_idol_of_screeauk" && s.kind==="modifier_idol_of_screeauk" && s.from===2078.4);
   assert.ok(status);
   const interval={"from":2078.4,"end":2084.9,"target":9,"expectedEnd":2084.9,"kind":"modifier_idol_of_screeauk","skill":"item_idol_of_screeauk","mask":15,"flags":0,"removed":2084.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_idol_of_screeauk","skill":"item_idol_of_screeauk","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_idol_of_screeauk','casts',{"at":2078400,"views":[[2078399,0,0,0],[2078400,1,1,1],[2079849,1,1,1],[2079850,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_idol_of_screeauk" && r.cast===2088 && r.actor===9);
   const expected={"key":"item_idol_of_screeauk","item":true,"actor":9,"point":[19291,15196],"aim":null,"origin":[19291,15196],"at":2078400,"cast":2088,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19292,15196]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
