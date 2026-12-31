// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_abyssal_blade','badges',{"at":2555500,"views":[[2555499,0,0,0],[2555500,1,1,1],[2556666,1,1,1],[2556667,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_bashed");
   const status=statuses[1].find(s=>s.skill==="item_abyssal_blade" && s.kind==="modifier_bashed" && s.from===2555.5);
   assert.ok(status);
   const interval={"from":2555.5,"end":2556.667,"target":1,"expectedEnd":2557.1,"kind":"modifier_bashed","skill":"item_abyssal_blade","mask":15,"flags":0,"removed":2556.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bashed","skill":"item_abyssal_blade","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_abyssal_blade','casts',{"at":2532000,"views":[[2531999,0,0,0],[2532000,1,1,1],[2533449,1,1,1],[2533450,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_abyssal_blade" && r.cast===8609 && r.actor===2);
   const expected={"key":"item_abyssal_blade","item":true,"actor":2,"point":[10876,11605],"aim":[10766,11668],"origin":[10876,11605],"at":2532000,"cast":8609,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10877,11605]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
