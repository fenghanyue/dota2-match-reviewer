// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_jidi_pollen_bag','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_jidi_pollen_bag");
   const status=statuses[5].find(s=>s.skill==="item_jidi_pollen_bag" && s.kind==="modifier_item_jidi_pollen_bag" && s.from===1303.367);
   assert.ok(status);
   const interval={"from":1303.367,"end":1307.433,"target":5,"expectedEnd":1312.367,"kind":"modifier_item_jidi_pollen_bag","skill":"item_jidi_pollen_bag","mask":15,"flags":0,"removed":1307.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_jidi_pollen_bag","skill":"item_jidi_pollen_bag","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1303367);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1303366,0,0,0],[1303367,1,0,1],[1307432,1,0,1],[1307433,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
