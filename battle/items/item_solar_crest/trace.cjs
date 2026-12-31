// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['item_solar_crest','badges',{"at":2082767,"views":[[2082766,0,0,0],[2082767,1,1,1],[2089766,1,1,1],[2089767,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_solar_crest_armor_addition");
   const status=statuses[5].find(s=>s.skill==="item_solar_crest" && s.kind==="modifier_item_solar_crest_armor_addition" && s.from===2082.767);
   assert.ok(status);
   const interval={"from":2082.767,"end":2089.767,"target":5,"expectedEnd":2089.767,"kind":"modifier_item_solar_crest_armor_addition","skill":"item_solar_crest","mask":15,"flags":0,"removed":2089.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_solar_crest_armor_addition","skill":"item_solar_crest","rank":5,"benefit":null};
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
