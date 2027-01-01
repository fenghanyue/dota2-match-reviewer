// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165777206':[
  ['mudgolem_cloak_aura','badges',{"at":464433,"views":[[464432,0,0,0],[464433,1,0,0],[492899,1,0,0],[492900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_mudgolem_cloak_aura_bonus");
   const status=statuses[5].find(s=>s.skill==="mudgolem_cloak_aura" && s.kind==="modifier_mudgolem_cloak_aura_bonus" && s.from===464.433 && s.auraSerial===13021);
   assert.ok(status);
   const interval={"from":464.433,"end":492.9,"target":5,"expectedEnd":464.933,"kind":"modifier_mudgolem_cloak_aura_bonus","skill":"mudgolem_cloak_aura","mask":15,"flags":8,"removed":492.9,"auraSerial":13021};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_mudgolem_cloak_aura_bonus","skill":"mudgolem_cloak_aura","rank":5,"benefit":null};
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
