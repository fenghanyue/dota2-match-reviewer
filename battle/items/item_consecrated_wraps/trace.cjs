// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['item_consecrated_wraps','badges',{"at":1503433,"views":[[1503432,0,0,0],[1503433,1,0,1],[1508432,1,0,1],[1508433,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_item_consecrated_wraps_auto_barrier");
   const status=statuses[6].find(s=>s.skill==="item_consecrated_wraps" && s.kind==="modifier_item_consecrated_wraps_auto_barrier" && s.from===1503.433);
   assert.ok(status);
   const interval={"from":1503.433,"end":1508.433,"target":6,"expectedEnd":1508.433,"kind":"modifier_item_consecrated_wraps_auto_barrier","skill":"item_consecrated_wraps","mask":10,"flags":0,"removed":1508.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_consecrated_wraps_auto_barrier","skill":"item_consecrated_wraps","rank":5,"benefit":true};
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
