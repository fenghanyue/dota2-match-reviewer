// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['kobold_disarm','badges',{"at":977967,"views":[[977966,0,0,0],[977967,1,0,0],[981466,1,0,0],[981467,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_break");
   const status=statuses[2].find(s=>s.skill==="kobold_disarm" && s.kind==="modifier_break" && s.from===977.967);
   assert.ok(status);
   const interval={"from":977.967,"end":981.467,"target":2,"expectedEnd":981.467,"kind":"modifier_break","skill":"kobold_disarm","mask":5,"flags":0,"removed":981.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_break","skill":"kobold_disarm","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kobold_disarm','hits',{"at":977967,"views":[[977966,0,0,0],[977967,1,0,0],[978326,1,0,0],[978327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="kobold_disarm" && r.at===977967 && r.actor===-1 && r.target===2);
   const expected={"key":"kobold_disarm","actor":-1,"at":977967,"target":2,"point":[20483,11296],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20484,11296]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
