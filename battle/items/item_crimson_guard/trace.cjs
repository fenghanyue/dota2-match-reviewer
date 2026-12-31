// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_crimson_guard','casts',{"at":2706767,"views":[[2706766,0,0,0],[2706767,1,1,1],[2708216,1,1,1],[2708217,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_crimson_guard" && r.cast===2475 && r.actor===9);
   const expected={"key":"item_crimson_guard","item":true,"actor":9,"point":[24264,17048],"aim":null,"origin":[24264,17048],"at":2706767,"cast":2475,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[24265,17048]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['item_crimson_guard','badges',{"at":1799467,"views":[[1799466,0,0,0],[1799467,1,1,0],[1803566,1,1,0],[1803567,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_buckler_effect");
   const status=statuses[0].find(s=>s.skill==="item_crimson_guard" && s.kind==="modifier_item_buckler_effect" && s.from===1799.467 && s.auraSerial===72281);
   assert.ok(status);
   const interval={"from":1799.467,"end":1803.567,"target":0,"expectedEnd":1799.967,"kind":"modifier_item_buckler_effect","skill":"item_crimson_guard","mask":15,"flags":8,"removed":1803.567,"auraSerial":72281};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_buckler_effect","skill":"item_crimson_guard","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
