// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_mjollnir','badges',{"at":1833333,"views":[[1833332,0,0,0],[1833333,1,1,0],[1845332,1,1,0],[1845333,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_item_mjollnir_static");
   const status=statuses[2].find(s=>s.skill==="item_mjollnir" && s.kind==="modifier_item_mjollnir_static" && s.from===1833.333);
   assert.ok(status);
   const interval={"from":1833.333,"end":1845.333,"target":2,"expectedEnd":1845.333,"kind":"modifier_item_mjollnir_static","skill":"item_mjollnir","mask":5,"flags":0,"removed":1845.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_mjollnir_static","skill":"item_mjollnir","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_mjollnir','casts',{"at":1713033,"views":[[1713032,0,0,0],[1713033,1,1,1],[1714482,1,1,1],[1714483,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_mjollnir" && r.cast===2487 && r.actor===4);
   const expected={"key":"item_mjollnir","item":true,"actor":4,"point":[22570.97014925373,15518.567164179105],"aim":null,"origin":[22573,15514],"at":1713033,"cast":2487,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22574,15514]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_mjollnir','hits',{"at":1685867,"views":[[1685866,0,0,0],[1685867,1,1,1],[1686226,1,1,1],[1686227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_mjollnir" && r.at===1685867 && r.actor===4 && r.target===6);
   const expected={"key":"item_mjollnir","actor":4,"at":1685867,"target":6,"point":[23210,15248],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[23211,15248]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
