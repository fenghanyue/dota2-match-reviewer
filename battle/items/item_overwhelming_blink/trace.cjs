// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166799960':[
  ['item_overwhelming_blink','badges',{"at":2964600,"views":[[2964599,0,0,0],[2964600,1,1,0],[2965833,1,1,0],[2965834,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_overwhelming_blink_debuff");
   const status=statuses[0].find(s=>s.skill==="item_overwhelming_blink" && s.kind==="modifier_item_overwhelming_blink_debuff" && s.from===2964.6);
   assert.ok(status);
   const interval={"from":2964.6,"end":2965.834,"target":0,"expectedEnd":2969.1,"kind":"modifier_item_overwhelming_blink_debuff","skill":"item_overwhelming_blink","mask":15,"flags":0,"removed":2965.834};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_overwhelming_blink_debuff","skill":"item_overwhelming_blink","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_overwhelming_blink','casts',{"at":2836034,"views":[[2836033,0,0,0],[2836034,1,0,1],[2837483,1,0,1],[2837484,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_overwhelming_blink" && r.cast===2982 && r.actor===9);
   const expected={"key":"item_overwhelming_blink","item":true,"actor":9,"point":[19234,15656],"aim":null,"origin":[19234,15656],"at":2836034,"cast":2982,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19235,15656]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_overwhelming_blink','hits',{"at":2898500,"views":[[2898499,0,0,0],[2898500,1,1,1],[2898859,1,1,1],[2898860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_overwhelming_blink" && r.at===2898500 && r.actor===9 && r.target===2);
   const expected={"key":"item_overwhelming_blink","actor":9,"at":2898500,"target":2,"point":[14086,20587],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14087,20587]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_overwhelming_blink','moves',{"at":2836034,"views":[[2836033,0,0,0],[2836034,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="item_overwhelming_blink" && r.cast===2982 && r.actor===9);
   const expected={"key":"item_overwhelming_blink","cast":2982,"origin":[18301,16412],"dest":[19234,15656],"actor":9,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[18302,16412]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
