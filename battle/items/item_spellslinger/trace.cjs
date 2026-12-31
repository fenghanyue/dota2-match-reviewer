// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_spellslinger','badges',{"at":1089833,"views":[[1089832,0,0,0],[1089833,1,1,0],[1097832,1,1,0],[1097833,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_spellslinger_restore");
   const status=statuses[1].find(s=>s.skill==="item_spellslinger" && s.kind==="modifier_spellslinger_restore" && s.from===1089.833);
   assert.ok(status);
   const interval={"from":1089.833,"end":1097.833,"target":1,"expectedEnd":1097.833,"kind":"modifier_spellslinger_restore","skill":"item_spellslinger","mask":5,"flags":0,"removed":1097.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_spellslinger_restore","skill":"item_spellslinger","rank":5,"benefit":true};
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
