// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_shivas_guard','casts',{"at":2706233,"views":[[2706232,0,0,0],[2706233,1,1,1],[2707682,1,1,1],[2707683,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_shivas_guard" && r.cast===2474 && r.actor===9);
   const expected={"key":"item_shivas_guard","item":true,"actor":9,"point":[24264,17048],"aim":null,"origin":[24264,17048],"at":2706233,"cast":2474,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[24265,17048]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_shivas_guard','hits',{"at":2706733,"views":[[2706732,0,0,0],[2706733,1,1,1],[2707092,1,1,1],[2707093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_shivas_guard" && r.at===2706733 && r.actor===9 && r.target===3);
   const expected={"key":"item_shivas_guard","actor":9,"at":2706733,"target":3,"point":[24429,16899],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[24430,16899]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_shivas_guard','badges',{"at":2438567,"views":[[2438566,0,0,0],[2438567,1,0,0],[2439066,1,0,0],[2439067,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_shivas_guard_aura");
   const status=statuses[5].find(s=>s.skill==="item_shivas_guard" && s.kind==="modifier_item_shivas_guard_aura" && s.from===2438.567);
   assert.ok(status);
   const interval={"from":2438.567,"end":2439.067,"target":5,"expectedEnd":2439.067,"kind":"modifier_item_shivas_guard_aura","skill":"item_shivas_guard","mask":15,"flags":8,"removed":2445.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_shivas_guard_aura","skill":"item_shivas_guard","rank":5,"benefit":false};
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
