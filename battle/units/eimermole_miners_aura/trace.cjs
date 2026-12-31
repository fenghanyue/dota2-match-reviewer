// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['eimermole_miners_aura','badges',{"at":480500,"views":[[480499,0,0,0],[480500,1,0,0],[483399,1,0,0],[483400,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_eimermole_miners");
   const status=statuses[0].find(s=>s.skill==="eimermole_miners_aura" && s.kind==="modifier_eimermole_miners" && s.from===480.5 && s.auraSerial===36461);
   assert.ok(status);
   const interval={"from":480.5,"end":483.4,"target":0,"expectedEnd":481,"kind":"modifier_eimermole_miners","skill":"eimermole_miners_aura","mask":5,"flags":8,"removed":483.4,"auraSerial":36461};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_eimermole_miners","skill":"eimermole_miners_aura","rank":5,"benefit":null};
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
