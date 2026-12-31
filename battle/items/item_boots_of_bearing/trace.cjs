// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['item_boots_of_bearing','badges',{"at":1378200,"views":[[1378199,0,0,0],[1378200,1,0,1],[1387066,1,0,1],[1387067,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_boots_of_bearing_aura");
   const status=statuses[5].find(s=>s.skill==="item_boots_of_bearing" && s.kind==="modifier_item_boots_of_bearing_aura" && s.from===1378.2 && s.auraSerial===43673);
   assert.ok(status);
   const interval={"from":1378.2,"end":1387.067,"target":5,"expectedEnd":1378.7,"kind":"modifier_item_boots_of_bearing_aura","skill":"item_boots_of_bearing","mask":15,"flags":8,"removed":1387.067,"auraSerial":43673};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_boots_of_bearing_aura","skill":"item_boots_of_bearing","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_boots_of_bearing','casts',{"at":1383433,"views":[[1383432,0,0,0],[1383433,1,1,1],[1384882,1,1,1],[1384883,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_boots_of_bearing" && r.cast===1658 && r.actor===6);
   const expected={"key":"item_boots_of_bearing","item":true,"actor":6,"point":[16197.300751879699,16100.601503759399],"aim":null,"origin":[16191,16087],"at":1383433,"cast":1658,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16192,16087]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
