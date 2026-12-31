// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['plus_high_five','casts',{"at":3500,"views":[[3499,0,0,0],[3500,1,1,1],[4259,1,1,1],[4260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="plus_high_five" && r.cast===0 && r.actor===7);
   const expected={"key":"plus_high_five","item":false,"actor":7,"point":[14873.924812030074,17470.48120300752],"aim":null,"origin":[14864,17468],"at":3500,"cast":0,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14865,17468]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
