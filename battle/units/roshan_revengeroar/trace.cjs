// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['roshan_revengeroar','badges',{"at":2605900,"views":[[2605899,0,0,0],[2605900,1,0,0],[2617866,1,0,0],[2617867,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_roshan_revengeroar");
   const status=statuses[0].find(s=>s.skill==="roshan_revengeroar" && s.kind==="modifier_roshan_revengeroar" && s.from===2605.9 && s.auraSerial===154738);
   assert.ok(status);
   const interval={"from":2605.9,"end":2617.867,"target":0,"expectedEnd":2606.4,"kind":"modifier_roshan_revengeroar","skill":"roshan_revengeroar","mask":5,"flags":8,"removed":2617.867,"auraSerial":154738};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_roshan_revengeroar","skill":"roshan_revengeroar","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['roshan_revengeroar','hits',{"at":2605900,"views":[[2605899,0,0,0],[2605900,1,0,0],[2606259,1,0,0],[2606260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="roshan_revengeroar" && r.at===2605900 && r.actor===-1 && r.target===4);
   const expected={"key":"roshan_revengeroar","actor":-1,"at":2605900,"target":4,"point":[13346,18540],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13347,18540]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
