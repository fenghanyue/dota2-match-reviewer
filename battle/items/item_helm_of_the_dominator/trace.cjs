// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522313':[
  ['item_helm_of_the_dominator','casts',{"at":524133,"views":[[524132,0,0,0],[524133,1,0,1],[525582,1,0,1],[525583,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_helm_of_the_dominator" && r.cast===565 && r.actor===8);
   const expected={"key":"item_helm_of_the_dominator","item":true,"actor":8,"point":[21316,12178],"aim":[21039,12690],"origin":[21316,12178],"at":524133,"cast":565,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21317,12178]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
