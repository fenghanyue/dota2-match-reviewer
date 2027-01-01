// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167179997':[
  ['black_dragon_dragonhide_aura','badges',{"at":1586433,"views":[[1586432,0,0,0],[1586433,1,0,0],[1593532,1,0,0],[1593533,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_black_dragon_dragonhide_aura_bonus");
   const status=statuses[5].find(s=>s.skill==="black_dragon_dragonhide_aura" && s.kind==="modifier_black_dragon_dragonhide_aura_bonus" && s.from===1586.433 && s.auraSerial===55220);
   assert.ok(status);
   const interval={"from":1586.433,"end":1593.533,"target":5,"expectedEnd":1586.933,"kind":"modifier_black_dragon_dragonhide_aura_bonus","skill":"black_dragon_dragonhide_aura","mask":10,"flags":8,"removed":1593.533,"auraSerial":55220};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_black_dragon_dragonhide_aura_bonus","skill":"black_dragon_dragonhide_aura","rank":5,"benefit":null};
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
