// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_pipe','badges',{"at":1807033,"views":[[1807032,0,0,0],[1807033,1,0,1],[1824933,1,0,1],[1824934,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_pipe_aura");
   const status=statuses[5].find(s=>s.skill==="item_pipe" && s.kind==="modifier_item_pipe_aura" && s.from===1807.033 && s.auraSerial===66332);
   assert.ok(status);
   const interval={"from":1807.033,"end":1824.934,"target":5,"expectedEnd":1807.533,"kind":"modifier_item_pipe_aura","skill":"item_pipe","mask":10,"flags":8,"removed":1824.934,"auraSerial":66332};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_pipe_aura","skill":"item_pipe","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_pipe','casts',{"at":1863400,"views":[[1863399,0,0,0],[1863400,1,1,1],[1864849,1,1,1],[1864850,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_pipe" && r.cast===6102 && r.actor===6);
   const expected={"key":"item_pipe","item":true,"actor":6,"point":[17436.203007518798,10139.436090225563],"aim":null,"origin":[17442,10148],"at":1863400,"cast":6102,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17443,10148]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
