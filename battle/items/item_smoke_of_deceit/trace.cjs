// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_smoke_of_deceit','badges',{"at":1375533,"views":[[1375532,0,0,0],[1375533,1,1,0],[1390232,1,1,0],[1390233,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_smoke_of_deceit");
   const status=statuses[0].find(s=>s.skill==="item_smoke_of_deceit" && s.kind==="modifier_smoke_of_deceit" && s.from===1375.533);
   assert.ok(status);
   const interval={"from":1375.533,"end":1390.233,"target":0,"expectedEnd":1425.533,"kind":"modifier_smoke_of_deceit","skill":"item_smoke_of_deceit","mask":5,"flags":0,"removed":1390.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_smoke_of_deceit","skill":"item_smoke_of_deceit","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_smoke_of_deceit','casts',{"at":1375533,"views":[[1375532,0,0,0],[1375533,1,1,0],[1376982,1,1,0],[1376983,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_smoke_of_deceit" && r.cast===1922 && r.actor===3);
   const expected={"key":"item_smoke_of_deceit","item":true,"actor":3,"point":[17742,16546],"aim":null,"origin":[17742,16546],"at":1375533,"cast":1922,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17743,16546]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
