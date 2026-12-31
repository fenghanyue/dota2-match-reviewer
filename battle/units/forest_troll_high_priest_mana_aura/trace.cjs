// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['forest_troll_high_priest_mana_aura','badges',{"at":597967,"views":[[597966,0,0,0],[597967,1,1,0],[603266,1,1,0],[603267,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_forest_troll_high_priest_mana_aura_bonus");
   const status=statuses[0].find(s=>s.skill==="forest_troll_high_priest_mana_aura" && s.kind==="modifier_forest_troll_high_priest_mana_aura_bonus" && s.from===597.967 && s.auraSerial===16874);
   assert.ok(status);
   const interval={"from":597.967,"end":603.267,"target":0,"expectedEnd":598.467,"kind":"modifier_forest_troll_high_priest_mana_aura_bonus","skill":"forest_troll_high_priest_mana_aura","mask":15,"flags":8,"removed":603.267,"auraSerial":16874};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_forest_troll_high_priest_mana_aura_bonus","skill":"forest_troll_high_priest_mana_aura","rank":5,"benefit":null};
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
