// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_skypiercer','badges',{"at":5140567,"views":[[5140566,0,0,0],[5140567,1,1,1],[5143566,1,0,1],[5143567,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_skypiercer_debuff");
   const status=statuses[6].find(s=>s.skill==="item_skypiercer" && s.kind==="modifier_skypiercer_debuff" && s.from===5140.567);
   assert.ok(status);
   const interval={"from":5140.567,"end":5143.567,"target":6,"expectedEnd":5143.567,"kind":"modifier_skypiercer_debuff","skill":"item_skypiercer","mask":15,"flags":0,"removed":5143.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skypiercer_debuff","skill":"item_skypiercer","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_skypiercer','casts',{"at":5140567,"views":[[5140566,0,0,0],[5140567,1,1,1],[5142016,1,1,1],[5142017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_skypiercer" && r.cast===4825 && r.actor===1);
   const expected={"key":"item_skypiercer","item":true,"actor":1,"point":[20096,21677],"aim":[20299,21771],"origin":[20096,21677],"at":5140567,"cast":4825,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20097,21677]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
