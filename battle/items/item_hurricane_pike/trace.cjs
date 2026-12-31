// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_hurricane_pike','moves',{"at":2366067,"views":[[2365599,0,0,0],[2365600,1,0,1],[2366066,1,0,1],[2366067,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="item_hurricane_pike" && r.cast===3558 && r.actor===7);
   const expected={"key":"item_hurricane_pike","cast":3558,"origin":[16993,16316],"dest":[17602,16273],"actor":7,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[16994,16316]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_hurricane_pike','casts',{"at":2365600,"views":[[2365599,0,0,0],[2365600,1,1,1],[2367049,1,0,1],[2367050,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_hurricane_pike" && r.cast===3558 && r.actor===7);
   const expected={"key":"item_hurricane_pike","item":true,"actor":7,"point":[17044,16313],"aim":null,"origin":[17044,16313],"at":2365600,"cast":3558,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17045,16313]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165841397':[
  ['item_hurricane_pike','badges',{"at":1942100,"views":[[1942099,0,0,0],[1942100,1,1,1],[1942266,1,1,1],[1942267,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_item_hurricane_pike_active_alternate");
   const status=statuses[3].find(s=>s.skill==="item_hurricane_pike" && s.kind==="modifier_item_hurricane_pike_active_alternate" && s.from===1942.1);
   assert.ok(status);
   const interval={"from":1942.1,"end":1942.267,"target":3,"expectedEnd":null,"kind":"modifier_item_hurricane_pike_active_alternate","skill":"item_hurricane_pike","mask":15,"flags":16,"removed":1942.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_hurricane_pike_active_alternate","skill":"item_hurricane_pike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249957':[
  ['item_hurricane_pike','hits',{"at":3209133,"views":[[3209132,0,0,0],[3209133,1,1,1],[3209492,1,1,1],[3209493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_hurricane_pike" && r.at===3209133 && r.actor===7 && r.target===7);
   const expected={"key":"item_hurricane_pike","actor":7,"at":3209133,"target":7,"point":[22828,15342],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22829,15342]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
