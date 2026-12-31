// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_helm_of_the_hivemind','badges',{"at":4104800,"views":[[4104799,0,0,0],[4104800,1,1,1],[4336899,1,1,0],[4336900,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_item_helm_of_the_hivemind");
   const status=statuses[3].find(s=>s.skill==="item_helm_of_the_hivemind" && s.kind==="modifier_item_helm_of_the_hivemind" && s.from===4104.8);
   assert.ok(status);
   const interval={"from":4104.8,"end":4336.9,"target":3,"expectedEnd":null,"kind":"modifier_item_helm_of_the_hivemind","skill":"item_helm_of_the_hivemind","mask":15,"flags":0,"removed":4336.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_helm_of_the_hivemind","skill":"item_helm_of_the_hivemind","rank":5,"benefit":null};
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
