// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_fallen_sky','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_item_fallen_sky_burn");
   const status=statuses[3].find(s=>s.skill==="item_fallen_sky" && s.kind==="modifier_item_fallen_sky_burn" && s.from===4205.567);
   assert.ok(status);
   const interval={"from":4205.567,"end":4209.967,"target":3,"expectedEnd":4211.567,"kind":"modifier_item_fallen_sky_burn","skill":"item_fallen_sky","mask":15,"flags":0,"removed":4209.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_fallen_sky_burn","skill":"item_fallen_sky","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(4205567);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[4205566,0,0,0],[4205567,1,1,0],[4209966,1,1,0],[4209967,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
