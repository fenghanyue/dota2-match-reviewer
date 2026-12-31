// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_arcane_blink','moves',{"at":2784534,"views":[[2784532,0,0,0],[2784533,1,1,0],[2784534,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="item_arcane_blink" && r.cast===3287 && r.actor===1);
   const expected={"key":"item_arcane_blink","cast":3287,"origin":[12068,10799],"dest":[12832,9952],"actor":1,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[12069,10799]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_arcane_blink','casts',{"at":2784533,"views":[[2784532,0,0,0],[2784533,1,1,1],[2785982,1,1,1],[2785983,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_arcane_blink" && r.cast===3287 && r.actor===1);
   const expected={"key":"item_arcane_blink","item":true,"actor":1,"point":[12068,10799],"aim":null,"origin":[12832,9952],"at":2784533,"cast":3287,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12833,9952]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
