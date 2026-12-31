// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_orchid','casts',{"at":1417000,"views":[[1416999,0,0,0],[1417000,1,1,1],[1418449,1,1,1],[1418450,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_orchid" && r.cast===1335 && r.actor===8);
   const expected={"key":"item_orchid","item":true,"actor":8,"point":[10523.5,16842],"aim":[10744,17011],"origin":[10523,16842],"at":1417000,"cast":1335,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10524,16842]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_orchid','hits',{"at":1422000,"views":[[1421999,0,0,0],[1422000,1,1,1],[1422359,1,1,1],[1422360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_orchid" && r.at===1422000 && r.actor===8 && r.target===0);
   const expected={"key":"item_orchid","actor":8,"at":1422000,"target":0,"point":[10588,17011],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10589,17011]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_orchid','badges',{"at":1680067,"views":[[1680066,0,0,0],[1680067,1,0,0],[1681466,1,0,0],[1681467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_orchid_malevolence_debuff");
   const status=statuses[0].find(s=>s.skill==="item_orchid" && s.kind==="modifier_orchid_malevolence_debuff" && s.from===1680.067);
   assert.ok(status);
   const interval={"from":1680.067,"end":1681.467,"target":0,"expectedEnd":1685.067,"kind":"modifier_orchid_malevolence_debuff","skill":"item_orchid","mask":15,"flags":4,"removed":1681.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_orchid_malevolence_debuff","skill":"item_orchid","rank":2,"benefit":false};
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
