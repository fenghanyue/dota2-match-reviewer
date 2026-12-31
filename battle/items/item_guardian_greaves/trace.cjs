// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_guardian_greaves','casts',{"at":1845600,"views":[[1845599,0,0,0],[1845600,1,1,1],[1847049,1,0,0],[1847050,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_guardian_greaves" && r.cast===6048 && r.actor===4);
   const expected={"key":"item_guardian_greaves","item":true,"actor":4,"point":[17330.5,9884.5],"aim":null,"origin":[17329,9876],"at":1845600,"cast":6048,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17330,9876]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_guardian_greaves','badges',{"at":2627000,"views":[[2626999,0,0,0],[2627000,1,0,1],[2627499,1,0,1],[2627500,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_guardian_greaves_aura");
   const status=statuses[5].find(s=>s.skill==="item_guardian_greaves" && s.kind==="modifier_item_guardian_greaves_aura" && s.from===2627);
   assert.ok(status);
   const interval={"from":2627,"end":2627.5,"target":5,"expectedEnd":2627.5,"kind":"modifier_item_guardian_greaves_aura","skill":"item_guardian_greaves","mask":10,"flags":8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_guardian_greaves_aura","skill":"item_guardian_greaves","rank":5,"benefit":null};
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
