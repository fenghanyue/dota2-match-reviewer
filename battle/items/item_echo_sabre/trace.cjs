// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_echo_sabre','badges',{"at":1681300,"views":[[1681299,0,0,0],[1681300,1,0,0],[1681466,1,0,0],[1681467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_echo_sabre_debuff");
   const status=statuses[0].find(s=>s.skill==="item_echo_sabre" && s.kind==="modifier_echo_sabre_debuff" && s.from===1681.3);
   assert.ok(status);
   const interval={"from":1681.3,"end":1681.467,"target":0,"expectedEnd":1682.1,"kind":"modifier_echo_sabre_debuff","skill":"item_echo_sabre","mask":15,"flags":0,"removed":1681.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_echo_sabre_debuff","skill":"item_echo_sabre","rank":5,"benefit":false};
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
