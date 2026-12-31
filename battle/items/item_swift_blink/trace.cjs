// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_swift_blink','badges',{"at":2042799,"views":[[2037066,0,0,0],[2037067,0,0,1],[2042799,1,1,1],[2042800,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_item_swift_blink_buff");
   const status=statuses[2].find(s=>s.skill==="item_swift_blink" && s.kind==="modifier_item_swift_blink_buff" && s.from===2037.067);
   assert.ok(status);
   const interval={"from":2037.067,"end":2042.8,"target":2,"expectedEnd":2043.067,"kind":"modifier_item_swift_blink_buff","skill":"item_swift_blink","mask":15,"flags":0,"removed":2042.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_swift_blink_buff","skill":"item_swift_blink","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_swift_blink','moves',{"at":2037067,"views":[[2037066,0,0,0],[2037067,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="item_swift_blink" && r.cast===3029 && r.actor===2);
   const expected={"key":"item_swift_blink","cast":3029,"origin":[15800,14078],"dest":[16956,13753],"actor":2,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15801,14078]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_swift_blink','casts',{"at":2037067,"views":[[2037066,0,0,0],[2037067,1,1,0],[2038516,1,1,0],[2038517,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_swift_blink" && r.cast===3029 && r.actor===2);
   const expected={"key":"item_swift_blink","item":true,"actor":2,"point":[16956,13753],"aim":null,"origin":[16956,13753],"at":2037067,"cast":3029,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16957,13753]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
