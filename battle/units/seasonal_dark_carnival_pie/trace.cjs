// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189909':[
  ['seasonal_dark_carnival_pie','casts',{"at":2845300,"views":[[2845299,0,0,0],[2845300,1,1,1],[2846059,1,1,1],[2846060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="seasonal_dark_carnival_pie" && r.cast===3970 && r.actor===2);
   const expected={"key":"seasonal_dark_carnival_pie","item":false,"actor":2,"point":[22123,21912],"aim":null,"origin":[22123,21912],"at":2845300,"cast":3970,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22124,21912]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
