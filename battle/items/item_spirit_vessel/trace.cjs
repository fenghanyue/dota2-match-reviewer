// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_spirit_vessel','casts',{"at":1068167,"views":[[1068166,0,0,0],[1068167,1,1,1],[1069616,1,1,1],[1069617,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_spirit_vessel" && r.cast===3183 && r.actor===7);
   const expected={"key":"item_spirit_vessel","item":true,"actor":7,"point":[15036,18899],"aim":[14248,18891],"origin":[15036,18899],"at":1068167,"cast":3183,"toggle":0,"stat":-1,"charges":1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15037,18899]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_spirit_vessel','hits',{"at":1069167,"views":[[1069166,0,0,0],[1069167,1,0,1],[1069526,1,0,1],[1069527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_spirit_vessel" && r.at===1069167 && r.actor===7 && r.target===2);
   const expected={"key":"item_spirit_vessel","actor":7,"at":1069167,"target":2,"point":[14005,18984],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14006,18984]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_spirit_vessel','badges',{"at":2412932,"views":[[2404932,0,0,0],[2404933,0,0,0],[2412932,1,1,0],[2412933,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_item_spirit_vessel_heal");
   const status=statuses[4].find(s=>s.skill==="item_spirit_vessel" && s.kind==="modifier_item_spirit_vessel_heal" && s.from===2404.933);
   assert.ok(status);
   const interval={"from":2404.933,"end":2412.933,"target":4,"expectedEnd":2412.933,"kind":"modifier_item_spirit_vessel_heal","skill":"item_spirit_vessel","mask":5,"flags":0,"removed":2412.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_spirit_vessel_heal","skill":"item_spirit_vessel","rank":5,"benefit":null};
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
