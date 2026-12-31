// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249993':[
  ['item_heavens_halberd','badges',{"at":1659700,"views":[[1659699,0,0,0],[1659700,1,1,1],[1661966,1,1,1],[1661967,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_heavens_halberd_debuff");
   const status=statuses[6].find(s=>s.skill==="item_heavens_halberd" && s.kind==="modifier_heavens_halberd_debuff" && s.from===1659.7);
   assert.ok(status);
   const interval={"from":1659.7,"end":1661.967,"target":6,"expectedEnd":1662.7,"kind":"modifier_heavens_halberd_debuff","skill":"item_heavens_halberd","mask":15,"flags":0,"removed":1661.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_heavens_halberd_debuff","skill":"item_heavens_halberd","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_heavens_halberd','casts',{"at":1659700,"views":[[1659699,0,0,0],[1659700,1,1,1],[1661149,1,1,1],[1661150,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_heavens_halberd" && r.cast===1804 && r.actor===4);
   const expected={"key":"item_heavens_halberd","item":true,"actor":4,"point":[10034.5,16866.5],"aim":[10152,17085],"origin":[10034,16865],"at":1659700,"cast":1804,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10035,16865]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
