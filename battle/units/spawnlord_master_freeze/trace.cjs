// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['spawnlord_master_freeze','badges',{"at":1206700,"views":[[1206699,0,0,0],[1206700,1,0,0],[1208032,1,0,0],[1208033,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_spawnlord_master_freeze_root");
   const status=statuses[2].find(s=>s.skill==="spawnlord_master_freeze" && s.kind==="modifier_spawnlord_master_freeze_root" && s.from===1206.7);
   assert.ok(status);
   const interval={"from":1206.7,"end":1208.033,"target":2,"expectedEnd":1208,"kind":"modifier_spawnlord_master_freeze_root","skill":"spawnlord_master_freeze","mask":5,"flags":2,"removed":1208.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_spawnlord_master_freeze_root","skill":"spawnlord_master_freeze","rank":3,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spawnlord_master_freeze','hits',{"at":1206833,"views":[[1206832,0,0,0],[1206833,1,0,0],[1207192,1,0,0],[1207193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="spawnlord_master_freeze" && r.at===1206833 && r.actor===-1 && r.target===2);
   const expected={"key":"spawnlord_master_freeze","actor":-1,"at":1206833,"target":2,"point":[20621,16306],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20622,16306]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
