// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['rune_regen','badges',{"at":1326367,"views":[[1326366,0,0,0],[1326367,1,1,1],[1326499,1,1,1],[1326500,0,0,0]],"slot":3,"intervalSkill":null},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_rune_regen");
   const status=statuses[3].find(s=>s.skill===null && s.kind==="modifier_rune_regen" && s.from===1326.367);
   assert.ok(status);
   const interval={"from":1326.367,"end":1326.5,"target":3,"expectedEnd":1356.367,"kind":"modifier_rune_regen","skill":null,"mask":15,"flags":0,"removed":1326.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_rune_regen","skill":null,"rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,rank:6}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
