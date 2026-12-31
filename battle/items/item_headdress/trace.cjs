// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_headdress','badges',{"at":1949100,"views":[[1949099,0,0,0],[1949100,1,0,1],[1949999,1,0,1],[1950000,1,1,1]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_headdress_aura");
   const status=statuses[5].find(s=>s.skill==="item_headdress" && s.kind==="modifier_item_headdress_aura" && s.from===1949.1);
   assert.ok(status);
   const interval={"from":1949.1,"end":1950,"target":5,"expectedEnd":1949.6,"kind":"modifier_item_headdress_aura","skill":"item_headdress","mask":15,"flags":8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_headdress_aura","skill":"item_headdress","rank":5,"benefit":true};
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
