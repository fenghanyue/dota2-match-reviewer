// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_orb_of_corrosion','badges',{"at":527867,"views":[[527866,0,0,0],[527867,1,1,1],[530866,1,1,1],[530867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_orb_of_corrosion_debuff");
   const status=statuses[5].find(s=>s.skill==="item_orb_of_corrosion" && s.kind==="modifier_orb_of_corrosion_debuff" && s.from===527.867);
   assert.ok(status);
   const interval={"from":527.867,"end":530.867,"target":5,"expectedEnd":530.867,"kind":"modifier_orb_of_corrosion_debuff","skill":"item_orb_of_corrosion","mask":15,"flags":0,"removed":533.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_orb_of_corrosion_debuff","skill":"item_orb_of_corrosion","rank":5,"benefit":null};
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
