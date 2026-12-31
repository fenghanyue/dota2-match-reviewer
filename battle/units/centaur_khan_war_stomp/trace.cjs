// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['centaur_khan_war_stomp','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="centaur_khan_war_stomp" && r.at===107467 && r.actor===-1 && r.target===5);
   const expected={"key":"centaur_khan_war_stomp","actor":-1,"at":107467,"target":5,"point":[21376,12613],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(107467);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21377,12613]}),assert.AssertionError);
   const views=[[107466,0,0,0],[107467,1,0,0],[107826,1,0,0],[107827,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['centaur_khan_war_stomp','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[6].find(s=>s.skill==="centaur_khan_war_stomp" && s.kind==="modifier_stunned" && s.from===1206.533);
   assert.ok(status);
   const interval={"from":1206.533,"end":1208.133,"target":6,"expectedEnd":1208.1329999999998,"kind":"modifier_stunned","skill":"centaur_khan_war_stomp","mask":15,"flags":0,"removed":1208.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"centaur_khan_war_stomp","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1206533);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1206532,0,0,0],[1206533,1,0,0],[1208132,1,0,0],[1208133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
