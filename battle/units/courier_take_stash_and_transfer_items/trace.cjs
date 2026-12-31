// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['courier_take_stash_and_transfer_items','casts',{"at":20400,"views":[[20399,0,0,0],[20400,1,0,0],[21159,1,0,0],[21160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="courier_take_stash_and_transfer_items" && r.cast===10 && r.actor===-1);
   const expected={"key":"courier_take_stash_and_transfer_items","item":false,"actor":-1,"point":[22888,22448],"aim":[14318,17843],"origin":[22888,22448],"at":20400,"cast":10,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22889,22448]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
