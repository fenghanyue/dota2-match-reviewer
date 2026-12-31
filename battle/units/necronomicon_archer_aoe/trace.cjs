// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['necronomicon_archer_aoe','badges',{"at":4339700,"views":[[4339699,0,0,0],[4339700,1,0,0],[4347166,1,0,0],[4347167,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_necronomicon_archer_aura");
   const status=statuses[0].find(s=>s.skill==="necronomicon_archer_aoe" && s.kind==="modifier_necronomicon_archer_aura" && s.from===4339.7 && s.auraSerial===371205);
   assert.ok(status);
   const interval={"from":4339.7,"end":4347.167,"target":0,"expectedEnd":4340.2,"kind":"modifier_necronomicon_archer_aura","skill":"necronomicon_archer_aoe","mask":5,"flags":8,"removed":4347.167,"auraSerial":371205};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_necronomicon_archer_aura","skill":"necronomicon_archer_aoe","rank":5,"benefit":null};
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
