// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_blight_stone','badges',{"at":671300,"views":[[671299,0,0,0],[671300,1,1,1],[674299,1,1,1],[674300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_blight_stone_buff");
   const status=statuses[0].find(s=>s.skill==="item_blight_stone" && s.kind==="modifier_blight_stone_buff" && s.from===671.3);
   assert.ok(status);
   const interval={"from":671.3,"end":674.3,"target":0,"expectedEnd":674.3,"kind":"modifier_blight_stone_buff","skill":"item_blight_stone","mask":15,"flags":0,"removed":674.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_blight_stone_buff","skill":"item_blight_stone","rank":5,"benefit":false};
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
