// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['hill_troll_rally','badges',{"at":963733,"views":[[963732,0,0,0],[963733,1,0,0],[984299,1,0,0],[984300,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_hill_troll_rally");
   const status=statuses[1].find(s=>s.skill==="hill_troll_rally" && s.kind==="modifier_hill_troll_rally" && s.from===963.733);
   assert.ok(status);
   const interval={"from":963.733,"end":984.3,"target":1,"expectedEnd":null,"kind":"modifier_hill_troll_rally","skill":"hill_troll_rally","mask":15,"flags":0,"removed":984.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_hill_troll_rally","skill":"hill_troll_rally","rank":5,"benefit":null};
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
