// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['spawnlord_master_stomp','badges',{"at":2238200,"views":[[2238199,0,0,0],[2238200,1,0,0],[2244199,1,0,0],[2244200,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_spawnlord_master_stomp");
   const status=statuses[8].find(s=>s.skill==="spawnlord_master_stomp" && s.kind==="modifier_spawnlord_master_stomp" && s.from===2238.2);
   assert.ok(status);
   const interval={"from":2238.2,"end":2244.2,"target":8,"expectedEnd":2244.2,"kind":"modifier_spawnlord_master_stomp","skill":"spawnlord_master_stomp","mask":10,"flags":0,"removed":2244.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_spawnlord_master_stomp","skill":"spawnlord_master_stomp","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spawnlord_master_stomp','hits',{"at":2238200,"views":[[2238199,0,0,0],[2238200,1,0,0],[2238559,1,0,0],[2238560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="spawnlord_master_stomp" && r.at===2238200 && r.actor===-1 && r.target===8);
   const expected={"key":"spawnlord_master_stomp","actor":-1,"at":2238200,"target":8,"point":[11644,16138],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11645,16138]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
