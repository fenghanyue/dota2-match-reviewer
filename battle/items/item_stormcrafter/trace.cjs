// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_stormcrafter','badges',{"at":2325800,"views":[[2325799,0,0,0],[2325800,1,1,1],[2326199,1,1,1],[2326200,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_item_stormcrafter_slow");
   const status=statuses[4].find(s=>s.skill==="item_stormcrafter" && s.kind==="modifier_item_stormcrafter_slow" && s.from===2325.8);
   assert.ok(status);
   const interval={"from":2325.8,"end":2326.2,"target":4,"expectedEnd":2326.2000000000003,"kind":"modifier_item_stormcrafter_slow","skill":"item_stormcrafter","mask":15,"flags":0,"removed":2326.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_stormcrafter_slow","skill":"item_stormcrafter","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_stormcrafter','hits',{"at":2325800,"views":[[2325799,0,0,0],[2325800,1,1,1],[2326159,1,1,1],[2326160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_stormcrafter" && r.at===2325800 && r.actor===9 && r.target===4);
   const expected={"key":"item_stormcrafter","actor":9,"at":2325800,"target":4,"point":[18274,17936],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18275,17936]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
