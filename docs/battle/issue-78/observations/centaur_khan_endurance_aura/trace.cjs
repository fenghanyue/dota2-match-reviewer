// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9170099890':[
  ['centaur_khan_endurance_aura','badges',{"at":376567,"views":[[376566,0,0,0],[376567,1,0,0],[390132,0,0,0],[390133,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_centaur_khan_endurance_aura_bonus");
   const status=statuses[5].find(s=>s.skill==="centaur_khan_endurance_aura" && s.kind==="modifier_centaur_khan_endurance_aura_bonus" && s.from===376.567 && s.auraSerial===10561);
   assert.ok(status);
   const interval={"from":376.567,"end":390.133,"target":5,"expectedEnd":377.067,"kind":"modifier_centaur_khan_endurance_aura_bonus","skill":"centaur_khan_endurance_aura","mask":15,"flags":8,"removed":390.133,"auraSerial":10561};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_centaur_khan_endurance_aura_bonus","skill":"centaur_khan_endurance_aura","rank":5,"benefit":null};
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
