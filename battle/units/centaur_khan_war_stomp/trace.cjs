// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['centaur_khan_war_stomp','hits',{"at":107467,"views":[[107466,0,0,0],[107467,1,0,0],[107826,1,0,0],[107827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="centaur_khan_war_stomp" && r.at===107467 && r.actor===-1 && r.target===5);
   const expected={"key":"centaur_khan_war_stomp","actor":-1,"at":107467,"target":5,"point":[21376,12613],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21377,12613]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166749868':[
  ['centaur_khan_war_stomp','casts',{"at":1438600,"views":[[1438599,0,0,0],[1438600,1,1,1],[1439359,1,1,1],[1439360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="centaur_khan_war_stomp" && r.cast===1678 && r.actor===6);
   const expected={"key":"centaur_khan_war_stomp","item":false,"actor":6,"point":[14859,11229],"aim":null,"origin":[14859,11229],"at":1438600,"cast":1678,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14860,11229]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['centaur_khan_war_stomp','badges',{"at":1206533,"views":[[1206532,0,0,0],[1206533,1,0,0],[1208132,1,0,0],[1208133,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[6].find(s=>s.skill==="centaur_khan_war_stomp" && s.kind==="modifier_stunned" && s.from===1206.533);
   assert.ok(status);
   const interval={"from":1206.533,"end":1208.133,"target":6,"expectedEnd":1208.1329999999998,"kind":"modifier_stunned","skill":"centaur_khan_war_stomp","mask":15,"flags":0,"removed":1208.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"centaur_khan_war_stomp","rank":1,"benefit":false};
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
