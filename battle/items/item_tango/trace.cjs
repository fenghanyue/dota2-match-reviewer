// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_tango','badges',{"at":31699,"views":[[15699,0,0,0],[15700,0,0,0],[31699,1,1,0],[31700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tango_heal");
   const status=statuses[0].find(s=>s.skill==="item_tango" && s.kind==="modifier_tango_heal" && s.from===15.7);
   assert.ok(status);
   const interval={"from":15.7,"end":31.7,"target":0,"expectedEnd":31.7,"kind":"modifier_tango_heal","skill":"item_tango","mask":5,"flags":0,"removed":31.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tango_heal","skill":"item_tango","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_tango','casts',{"at":15700,"views":[[15699,0,0,0],[15700,1,1,0],[17149,1,1,0],[17150,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_tango" && r.cast===9 && r.actor===0);
   const expected={"key":"item_tango","item":true,"actor":0,"point":[14183.5,15210.5],"aim":null,"origin":[14188,15209],"at":15700,"cast":9,"toggle":0,"stat":-1,"charges":2,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14189,15209]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
