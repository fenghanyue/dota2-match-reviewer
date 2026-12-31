// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['drow_ranger_frost_arrows','badges',{"at":522367,"views":[[522366,0,0,0],[522367,1,1,1],[523866,1,1,1],[523867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_drow_ranger_frost_arrows_slow");
   const status=statuses[5].find(s=>s.skill==="drow_ranger_frost_arrows" && s.kind==="modifier_drow_ranger_frost_arrows_slow" && s.from===522.367);
   assert.ok(status);
   const interval={"from":522.367,"end":523.867,"target":5,"expectedEnd":523.867,"kind":"modifier_drow_ranger_frost_arrows_slow","skill":"drow_ranger_frost_arrows","mask":15,"flags":0,"removed":524.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_frost_arrows_slow","skill":"drow_ranger_frost_arrows","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_multishot','badges',{"at":203500,"views":[[203499,0,0,0],[203500,1,1,1],[204799,1,1,1],[204800,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_drow_ranger_multishot");
   const status=statuses[1].find(s=>s.skill==="drow_ranger_multishot" && s.kind==="modifier_drow_ranger_multishot" && s.from===203.5);
   assert.ok(status);
   const interval={"from":203.5,"end":204.8,"target":1,"expectedEnd":205.25,"kind":"modifier_drow_ranger_multishot","skill":"drow_ranger_multishot","mask":15,"flags":0,"removed":204.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_multishot","skill":"drow_ranger_multishot","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_trueshot','badges',{"at":11033,"views":[[11032,0,0,0],[11033,1,1,0],[12666,1,1,0],[12667,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_drow_ranger_marksmanship_aura_bonus");
   const status=statuses[0].find(s=>s.skill==="drow_ranger_trueshot" && s.kind==="modifier_drow_ranger_marksmanship_aura_bonus" && s.from===11.033 && s.auraSerial===914);
   assert.ok(status);
   const interval={"from":11.033,"end":12.667,"target":0,"expectedEnd":11.533,"kind":"modifier_drow_ranger_marksmanship_aura_bonus","skill":"drow_ranger_trueshot","mask":5,"flags":8,"removed":12.667,"auraSerial":914};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_marksmanship_aura_bonus","skill":"drow_ranger_trueshot","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_wave_of_silence','badges',{"at":675267,"views":[[675266,0,0,0],[675267,1,1,1],[676199,1,1,1],[676200,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_drow_ranger_wave_of_silence_buff");
   const status=statuses[1].find(s=>s.skill==="drow_ranger_wave_of_silence" && s.kind==="modifier_drow_ranger_wave_of_silence_buff" && s.from===675.267);
   assert.ok(status);
   const interval={"from":675.267,"end":676.2,"target":1,"expectedEnd":678.267,"kind":"modifier_drow_ranger_wave_of_silence_buff","skill":"drow_ranger_wave_of_silence","mask":15,"flags":0,"removed":676.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_wave_of_silence_buff","skill":"drow_ranger_wave_of_silence","rank":5,"benefit":null};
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
