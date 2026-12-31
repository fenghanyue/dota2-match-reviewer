// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166749868':[
  ['kobold_tunneler_prospecting','badges',{"at":293367,"views":[[293366,0,0,0],[293367,1,0,1],[295366,1,0,1],[295367,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_kobold_tunneler_prospecting_aura_money");
   const status=statuses[5].find(s=>s.skill==="kobold_tunneler_prospecting" && s.kind==="modifier_kobold_tunneler_prospecting_aura_money" && s.from===293.367 && s.auraSerial===7857);
   assert.ok(status);
   const interval={"from":293.367,"end":295.367,"target":5,"expectedEnd":293.867,"kind":"modifier_kobold_tunneler_prospecting_aura_money","skill":"kobold_tunneler_prospecting","mask":10,"flags":8,"removed":295.367,"auraSerial":7857};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kobold_tunneler_prospecting_aura_money","skill":"kobold_tunneler_prospecting","rank":5,"benefit":null};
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
