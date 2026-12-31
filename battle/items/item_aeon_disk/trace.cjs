// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_aeon_disk','badges',{"at":4115733,"views":[[4115732,0,0,0],[4115733,1,1,1],[4118232,1,1,1],[4118233,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_item_aeon_disk_buff");
   const status=statuses[3].find(s=>s.skill==="item_aeon_disk" && s.kind==="modifier_item_aeon_disk_buff" && s.from===4115.733);
   assert.ok(status);
   const interval={"from":4115.733,"end":4118.233,"target":3,"expectedEnd":4118.233,"kind":"modifier_item_aeon_disk_buff","skill":"item_aeon_disk","mask":15,"flags":0,"removed":4118.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_aeon_disk_buff","skill":"item_aeon_disk","rank":5,"benefit":null};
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
