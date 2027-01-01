// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167179997':[
  ['granite_golem_hp_aura','badges',{"at":1010433,"views":[[1010432,0,0,0],[1010433,1,0,0],[1015466,1,0,0],[1015467,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_granite_golem_hp_aura_bonus");
   const status=statuses[6].find(s=>s.skill==="granite_golem_hp_aura" && s.kind==="modifier_granite_golem_hp_aura_bonus" && s.from===1010.433 && s.auraSerial===32182);
   assert.ok(status);
   const interval={"from":1010.433,"end":1015.467,"target":6,"expectedEnd":1010.933,"kind":"modifier_granite_golem_hp_aura_bonus","skill":"granite_golem_hp_aura","mask":15,"flags":8,"removed":1015.467,"auraSerial":32182};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_granite_golem_hp_aura_bonus","skill":"granite_golem_hp_aura","rank":5,"benefit":null};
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
