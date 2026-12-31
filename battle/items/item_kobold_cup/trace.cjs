// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_kobold_cup','casts',{"at":419700,"views":[[419699,0,0,0],[419700,1,1,0],[421149,1,1,0],[421150,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_kobold_cup" && r.cast===1178 && r.actor===4);
   const expected={"key":"item_kobold_cup","item":true,"actor":4,"point":[8575,18381],"aim":null,"origin":[8575,18381],"at":419700,"cast":1178,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[8576,18381]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['item_kobold_cup','badges',{"at":1369167,"views":[[1369166,0,0,0],[1369167,1,1,0],[1377166,1,1,0],[1377167,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_kobold_cup");
   const status=statuses[1].find(s=>s.skill==="item_kobold_cup" && s.kind==="modifier_item_kobold_cup" && s.from===1369.167);
   assert.ok(status);
   const interval={"from":1369.167,"end":1377.167,"target":1,"expectedEnd":1377.167,"kind":"modifier_item_kobold_cup","skill":"item_kobold_cup","mask":5,"flags":0,"removed":1377.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_kobold_cup","skill":"item_kobold_cup","rank":5,"benefit":null};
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
