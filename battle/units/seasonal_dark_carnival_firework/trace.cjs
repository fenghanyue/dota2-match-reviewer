// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['seasonal_dark_carnival_firework','casts',{"at":1328667,"views":[[1328666,0,0,0],[1328667,1,0,1],[1329426,1,0,1],[1329427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="seasonal_dark_carnival_firework" && r.cast===4070 && r.actor===9);
   const expected={"key":"seasonal_dark_carnival_firework","item":false,"actor":9,"point":[20335,15940],"aim":null,"origin":[20335,15940],"at":1328667,"cast":4070,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20336,15940]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
