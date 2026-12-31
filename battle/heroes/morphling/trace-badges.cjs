// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['morphling_adaptive_strike_agi','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[3].find(s=>s.skill==="morphling_adaptive_strike_agi" && s.kind==="modifier_stunned" && s.from===2940.567);
   assert.ok(status);
   const interval={"from":2940.567,"end":2942.3,"target":3,"expectedEnd":2942.2989572,"kind":"modifier_stunned","skill":"morphling_adaptive_strike_agi","mask":15,"flags":0,"removed":2942.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"morphling_adaptive_strike_agi","rank":1,"benefit":false,"detail":"morph-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2940567);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2940566,0,0,0],[2940567,1,1,1],[2942299,1,0,1],[2942300,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_agi','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_morphling_morph_agi");
   const status=statuses[3].find(s=>s.skill==="morphling_morph_agi" && s.kind==="modifier_morphling_morph_agi" && s.from===195.533);
   assert.ok(status);
   const interval={"from":195.533,"end":196.333,"target":3,"expectedEnd":null,"kind":"modifier_morphling_morph_agi","skill":"morphling_morph_agi","mask":15,"flags":0,"removed":196.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_morphling_morph_agi","skill":"morphling_morph_agi","rank":4,"benefit":null,"detail":"morph-agi"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(195533);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[195532,0,0,0],[195533,1,1,1],[196332,1,1,1],[196333,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_str','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_morphling_morph_str");
   const status=statuses[3].find(s=>s.skill==="morphling_morph_str" && s.kind==="modifier_morphling_morph_str" && s.from===223.933);
   assert.ok(status);
   const interval={"from":223.933,"end":224.533,"target":3,"expectedEnd":null,"kind":"modifier_morphling_morph_str","skill":"morphling_morph_str","mask":15,"flags":0,"removed":224.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_morphling_morph_str","skill":"morphling_morph_str","rank":4,"benefit":null,"detail":"morph-str"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(223933);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[223932,0,0,0],[223933,1,1,1],[224532,1,1,1],[224533,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_replicate','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_morphling_replicate_manager");
   const status=statuses[3].find(s=>s.skill==="morphling_replicate" && s.kind==="modifier_morphling_replicate_manager" && s.from===1274.133);
   assert.ok(status);
   const interval={"from":1274.133,"end":1310.133,"target":3,"expectedEnd":1310.133,"kind":"modifier_morphling_replicate_manager","skill":"morphling_replicate","mask":0,"flags":0,"removed":1310.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_morphling_replicate_manager","skill":"morphling_replicate","rank":4,"benefit":true,"detail":"morph-copy"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1274133);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1274132,0,0,0],[1274133,1,1,0],[1310132,1,1,0],[1310133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
