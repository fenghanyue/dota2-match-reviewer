// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_sheepstick','badges',{"at":3001267,"views":[[3001266,0,0,0],[3001267,1,1,1],[3004066,1,1,1],[3004067,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_sheepstick_debuff");
   const status=statuses[5].find(s=>s.skill==="item_sheepstick" && s.kind==="modifier_sheepstick_debuff" && s.from===3001.267);
   assert.ok(status);
   const interval={"from":3001.267,"end":3004.067,"target":5,"expectedEnd":3004.067,"kind":"modifier_sheepstick_debuff","skill":"item_sheepstick","mask":15,"flags":4,"removed":3004.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sheepstick_debuff","skill":"item_sheepstick","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_sheepstick','casts',{"at":3001267,"views":[[3001266,0,0,0],[3001267,1,1,1],[3002716,1,1,1],[3002717,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_sheepstick" && r.cast===3549 && r.actor===4);
   const expected={"key":"item_sheepstick","item":true,"actor":4,"point":[22689,21380],"aim":[22727,21954],"origin":[22689,21380],"at":3001267,"cast":3549,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22690,21380]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
