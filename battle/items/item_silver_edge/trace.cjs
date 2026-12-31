// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_silver_edge','casts',{"at":2733900,"views":[[2733899,0,0,0],[2733900,1,0,1],[2735349,1,0,1],[2735350,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_silver_edge" && r.cast===2521 && r.actor===6);
   const expected={"key":"item_silver_edge","item":true,"actor":6,"point":[22987.75939849624,16005.345864661655],"aim":null,"origin":[22989,16018],"at":2733900,"cast":2521,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22990,16018]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249957':[
  ['item_silver_edge','hits',{"at":4157000,"views":[[4156999,0,0,0],[4157000,1,1,0],[4157359,1,1,0],[4157360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_silver_edge" && r.at===4157000 && r.actor===2 && r.target===2);
   const expected={"key":"item_silver_edge","actor":2,"at":4157000,"target":2,"point":[23212,14963],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[23213,14963]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_silver_edge','badges',{"at":2850234,"views":[[2850233,0,0,0],[2850234,1,0,1],[2853699,1,0,1],[2853700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_silver_edge_debuff");
   const status=statuses[0].find(s=>s.skill==="item_silver_edge" && s.kind==="modifier_silver_edge_debuff" && s.from===2850.234);
   assert.ok(status);
   const interval={"from":2850.234,"end":2853.7,"target":0,"expectedEnd":2855.234,"kind":"modifier_silver_edge_debuff","skill":"item_silver_edge","mask":15,"flags":0,"removed":2853.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_silver_edge_debuff","skill":"item_silver_edge","rank":5,"benefit":null};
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
