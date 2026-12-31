// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['monkey_king_boundless_strike','casts',{"at":42733,"views":[[42732,0,0,0],[42733,1,1,1],[43492,1,1,1],[43493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="monkey_king_boundless_strike" && r.cast===20 && r.actor===2);
   const expected={"key":"monkey_king_boundless_strike","item":false,"actor":2,"point":[16111,15875],"aim":null,"origin":[16111,15875],"at":42733,"cast":20,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16112,15875]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_primal_spring','casts',{"at":760167,"views":[[760166,0,0,0],[760167,1,1,0],[760926,1,1,0],[760927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="monkey_king_primal_spring" && r.cast===613 && r.actor===2);
   const expected={"key":"monkey_king_primal_spring","item":false,"actor":2,"point":[17429,16495],"aim":null,"origin":[17429,16495],"at":760167,"cast":613,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17430,16495]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_primal_spring_early','casts',{"at":761467,"views":[[761466,0,0,0],[761467,1,1,0],[762226,1,1,0],[762227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="monkey_king_primal_spring_early" && r.cast===615 && r.actor===2);
   const expected={"key":"monkey_king_primal_spring_early","item":false,"actor":2,"point":[17476,16422],"aim":null,"origin":[17476,16422],"at":761467,"cast":615,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17477,16422]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_transfiguration','casts',{"at":2178067,"views":[[2178066,0,0,0],[2178067,1,1,0],[2178826,1,1,0],[2178827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="monkey_king_transfiguration" && r.cast===2203 && r.actor===2);
   const expected={"key":"monkey_king_transfiguration","item":false,"actor":2,"point":[12679,10438],"aim":null,"origin":[12679,10438],"at":2178067,"cast":2203,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12680,10438]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_tree_dance','casts',{"at":758900,"views":[[758899,0,0,0],[758900,1,1,1],[759659,1,1,0],[759660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="monkey_king_tree_dance" && r.cast===608 && r.actor===2);
   const expected={"key":"monkey_king_tree_dance","item":false,"actor":2,"point":[16904.57894736842,16923.39097744361],"aim":null,"origin":[16882,16942],"at":758900,"cast":608,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16883,16942]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_wukongs_command','casts',{"at":376800,"views":[[376799,0,0,0],[376800,1,1,1],[377559,1,1,1],[377560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="monkey_king_wukongs_command" && r.cast===230 && r.actor===2);
   const expected={"key":"monkey_king_wukongs_command","item":false,"actor":2,"point":[10538,20059],"aim":null,"origin":[10538,20059],"at":376800,"cast":230,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10539,20059]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
