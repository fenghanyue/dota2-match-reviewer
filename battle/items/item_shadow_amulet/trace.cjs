// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_shadow_amulet','badges',{"at":1402532,"views":[[1399032,0,0,0],[1399033,0,0,0],[1402532,1,0,1],[1402533,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_item_shadow_amulet_fade");
   const status=statuses[7].find(s=>s.skill==="item_shadow_amulet" && s.kind==="modifier_item_shadow_amulet_fade" && s.from===1399.033);
   assert.ok(status);
   const interval={"from":1399.033,"end":1402.533,"target":7,"expectedEnd":1402.533,"kind":"modifier_item_shadow_amulet_fade","skill":"item_shadow_amulet","mask":10,"flags":0,"removed":1402.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_shadow_amulet_fade","skill":"item_shadow_amulet","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_shadow_amulet','casts',{"at":1399033,"views":[[1399032,0,0,0],[1399033,1,0,1],[1400482,1,0,1],[1400483,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_shadow_amulet" && r.cast===1979 && r.actor===7);
   const expected={"key":"item_shadow_amulet","item":true,"actor":7,"point":[24399.567164179105,16408.074626865673],"aim":null,"origin":[24395,16403],"at":1399033,"cast":1979,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[24396,16403]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
