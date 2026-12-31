// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_moon_shard','casts',{"at":3684100,"views":[[3684099,0,0,0],[3684100,1,0,1],[3685549,1,0,1],[3685550,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_moon_shard" && r.cast===3496 && r.actor===6);
   const expected={"key":"item_moon_shard","item":true,"actor":6,"point":[22632,21069],"aim":null,"origin":[22632,21069],"at":3684100,"cast":3496,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22633,21069]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_moon_shard','badges',{"at":2631199,"views":[[2628999,0,0,0],[2629000,0,0,0],[2631199,1,0,1],[2631200,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_moon_shard_consumed");
   const status=statuses[5].find(s=>s.skill==="item_moon_shard" && s.kind==="modifier_item_moon_shard_consumed" && s.from===2629);
   assert.ok(status);
   const interval={"from":2629,"end":2631.2,"target":5,"expectedEnd":null,"kind":"modifier_item_moon_shard_consumed","skill":"item_moon_shard","mask":10,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_moon_shard_consumed","skill":"item_moon_shard","rank":5,"benefit":null};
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
