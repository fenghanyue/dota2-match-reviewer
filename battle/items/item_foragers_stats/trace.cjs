// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_foragers_stats','casts',{"at":966567,"views":[[966566,0,0,0],[966567,1,1,0],[968016,1,1,0],[968017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_foragers_stats" && r.cast===1262 && r.actor===1);
   const expected={"key":"item_foragers_stats","item":true,"actor":1,"point":[15695.671641791045,16450.4776119403],"aim":null,"origin":[15707,16449],"at":966567,"cast":1262,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15708,16449]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
