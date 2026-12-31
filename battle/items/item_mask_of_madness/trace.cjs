// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_mask_of_madness','badges',{"at":1204632,"views":[[1198632,0,0,0],[1198633,0,0,0],[1204632,1,0,1],[1204633,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_mask_of_madness_berserk");
   const status=statuses[5].find(s=>s.skill==="item_mask_of_madness" && s.kind==="modifier_item_mask_of_madness_berserk" && s.from===1198.633);
   assert.ok(status);
   const interval={"from":1198.633,"end":1204.633,"target":5,"expectedEnd":1204.633,"kind":"modifier_item_mask_of_madness_berserk","skill":"item_mask_of_madness","mask":10,"flags":4,"removed":1204.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_mask_of_madness_berserk","skill":"item_mask_of_madness","rank":2,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_mask_of_madness','casts',{"at":1198633,"views":[[1198632,0,0,0],[1198633,1,0,1],[1200082,1,0,1],[1200083,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_mask_of_madness" && r.cast===1657 && r.actor===5);
   const expected={"key":"item_mask_of_madness","item":true,"actor":5,"point":[16573.089552238805,16450.17910447761],"aim":null,"origin":[16567,16438],"at":1198633,"cast":1657,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16568,16438]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
