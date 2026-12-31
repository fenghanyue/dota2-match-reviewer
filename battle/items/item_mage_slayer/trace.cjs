// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166429977':[
  ['item_mage_slayer','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_mage_slayer_debuff");
   const status=statuses[0].find(s=>s.skill==="item_mage_slayer" && s.kind==="modifier_item_mage_slayer_debuff" && s.from===999.967);
   assert.ok(status);
   const interval={"from":999.967,"end":1002.967,"target":0,"expectedEnd":1002.967,"kind":"modifier_item_mage_slayer_debuff","skill":"item_mage_slayer","mask":15,"flags":0,"removed":1007.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_mage_slayer_debuff","skill":"item_mage_slayer","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(999967);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[999966,0,0,0],[999967,1,1,1],[1002966,1,1,1],[1002967,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
