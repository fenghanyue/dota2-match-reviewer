// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_balmhook','badges',{"at":2400367,"views":[[2400366,0,0,0],[2400367,1,1,0],[2412366,1,1,0],[2412367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_balmhook_protection");
   const status=statuses[0].find(s=>s.skill==="item_balmhook" && s.kind==="modifier_item_balmhook_protection" && s.from===2400.367);
   assert.ok(status);
   const interval={"from":2400.367,"end":2412.367,"target":0,"expectedEnd":2412.367,"kind":"modifier_item_balmhook_protection","skill":"item_balmhook","mask":5,"flags":0,"removed":2419.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_balmhook_protection","skill":"item_balmhook","rank":5,"benefit":null};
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
