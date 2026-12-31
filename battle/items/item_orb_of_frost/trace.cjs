// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_orb_of_frost','badges',{"at":2669434,"views":[[2669433,0,0,0],[2669434,1,1,1],[2670733,1,1,1],[2670734,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_orb_of_frost_debuff");
   const status=statuses[2].find(s=>s.skill==="item_orb_of_frost" && s.kind==="modifier_orb_of_frost_debuff" && s.from===2669.434);
   assert.ok(status);
   const interval={"from":2669.434,"end":2670.734,"target":2,"expectedEnd":2672.7340002,"kind":"modifier_orb_of_frost_debuff","skill":"item_orb_of_frost","mask":15,"flags":0,"removed":2670.734};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_orb_of_frost_debuff","skill":"item_orb_of_frost","rank":5,"benefit":false};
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
