// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['necronomicon_archer_purge','badges',{"at":4837733,"views":[[4837732,0,0,0],[4837733,1,0,0],[4841732,1,0,0],[4841733,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_necronomicon_archer_purge");
   const status=statuses[7].find(s=>s.skill==="necronomicon_archer_purge" && s.kind==="modifier_necronomicon_archer_purge" && s.from===4837.733);
   assert.ok(status);
   const interval={"from":4837.733,"end":4841.733,"target":7,"expectedEnd":4841.733,"kind":"modifier_necronomicon_archer_purge","skill":"necronomicon_archer_purge","mask":15,"flags":0,"removed":4841.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_necronomicon_archer_purge","skill":"necronomicon_archer_purge","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necronomicon_archer_purge','casts',{"at":4837733,"views":[[4837732,0,0,0],[4837733,1,0,0],[4838492,1,0,0],[4838493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="necronomicon_archer_purge" && r.cast===4530 && r.actor===-1);
   const expected={"key":"necronomicon_archer_purge","item":false,"actor":-1,"point":[23069,19718],"aim":[22829,19642],"origin":[23069,19718],"at":4837733,"cast":4530,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23070,19718]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
