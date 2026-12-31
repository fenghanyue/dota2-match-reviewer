// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['item_cheese','casts',{"at":2753567,"views":[[2753566,0,0,0],[2753567,1,1,1],[2755016,1,1,1],[2755017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_cheese" && r.cast===2612 && r.actor===0);
   const expected={"key":"item_cheese","item":true,"actor":0,"point":[10920.255639097744,11054.834586466166],"aim":null,"origin":[10921,11066],"at":2753567,"cast":2612,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10922,11066]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
