// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_diffusal_blade','badges',{"at":1140833,"views":[[1140832,0,0,0],[1140833,1,1,1],[1143699,1,1,1],[1143700,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_diffusal_blade_slow");
   const status=statuses[5].find(s=>s.skill==="item_diffusal_blade" && s.kind==="modifier_item_diffusal_blade_slow" && s.from===1140.833);
   assert.ok(status);
   const interval={"from":1140.833,"end":1143.7,"target":5,"expectedEnd":1144.833,"kind":"modifier_item_diffusal_blade_slow","skill":"item_diffusal_blade","mask":15,"flags":0,"removed":1143.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_diffusal_blade_slow","skill":"item_diffusal_blade","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_diffusal_blade','casts',{"at":1140833,"views":[[1140832,0,0,0],[1140833,1,1,1],[1142282,1,1,1],[1142283,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_diffusal_blade" && r.cast===1551 && r.actor===1);
   const expected={"key":"item_diffusal_blade","item":true,"actor":1,"point":[14989,22373],"aim":[14844,22607],"origin":[14989,22373],"at":1140833,"cast":1551,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14990,22373]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
