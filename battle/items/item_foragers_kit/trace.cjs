// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_foragers_kit','badges',{"at":626000,"views":[[625999,0,0,0],[626000,1,1,0],[1077099,0,0,0],[1077100,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_foragers_kit");
   const status=statuses[1].find(s=>s.skill==="item_foragers_kit" && s.kind==="modifier_foragers_kit" && s.from===626);
   assert.ok(status);
   const interval={"from":626,"end":1077.1,"target":1,"expectedEnd":null,"kind":"modifier_foragers_kit","skill":"item_foragers_kit","mask":5,"flags":0,"removed":1077.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_foragers_kit","skill":"item_foragers_kit","rank":5,"benefit":null};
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
