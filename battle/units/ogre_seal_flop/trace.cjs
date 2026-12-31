// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['ogre_seal_flop','hits',{"at":988600,"views":[[988599,0,0,0],[988600,1,0,0],[988959,1,0,0],[988960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ogre_seal_flop" && r.at===988600 && r.actor===-1 && r.target===8);
   const expected={"key":"ogre_seal_flop","actor":-1,"at":988600,"target":8,"point":[20487,16272],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20488,16272]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['ogre_seal_flop','badges',{"at":2886967,"views":[[2886966,0,0,0],[2886967,1,0,0],[2888466,1,0,0],[2888467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_ogre_seal_flop_slow");
   const status=statuses[0].find(s=>s.skill==="ogre_seal_flop" && s.kind==="modifier_ogre_seal_flop_slow" && s.from===2886.967);
   assert.ok(status);
   const interval={"from":2886.967,"end":2888.467,"target":0,"expectedEnd":2888.467,"kind":"modifier_ogre_seal_flop_slow","skill":"ogre_seal_flop","mask":5,"flags":0,"removed":2888.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_seal_flop_slow","skill":"ogre_seal_flop","rank":5,"benefit":false};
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
