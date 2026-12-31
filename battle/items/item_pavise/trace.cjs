// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['item_pavise','badges',{"at":1313633,"views":[[1313632,0,0,0],[1313633,1,1,1],[1320632,1,0,1],[1320633,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_item_pavise_shield");
   const status=statuses[6].find(s=>s.skill==="item_pavise" && s.kind==="modifier_item_pavise_shield" && s.from===1313.633);
   assert.ok(status);
   const interval={"from":1313.633,"end":1320.633,"target":6,"expectedEnd":1320.633,"kind":"modifier_item_pavise_shield","skill":"item_pavise","mask":15,"flags":0,"removed":1320.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_pavise_shield","skill":"item_pavise","rank":5,"benefit":null};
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
