// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167910844':[
  ['item_heavy_blade','casts',{"at":4274600,"views":[[4274599,0,0,0],[4274600,1,0,1],[4276049,1,0,1],[4276050,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_heavy_blade" && r.cast===6848 && r.actor===7);
   const expected={"key":"item_heavy_blade","item":true,"actor":7,"point":[22944,21992],"aim":null,"origin":[22944,21992],"at":4274600,"cast":6848,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22945,21992]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
