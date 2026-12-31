// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_power_treads','casts',{"at":303067,"views":[[303066,0,0,0],[303067,1,0,1],[304516,1,0,1],[304517,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_power_treads" && r.cast===248 && r.actor===7);
   const expected={"key":"item_power_treads","item":true,"actor":7,"point":[16820.93233082707,17788.84962406015],"aim":null,"origin":[16821,17789],"at":303067,"cast":248,"toggle":0,"stat":0,"charges":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16822,17789]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
