// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_manta','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_manta" && r.cast===4948 && r.actor===1);
   const expected={"key":"item_manta","item":true,"actor":1,"point":[20158,12514],"aim":null,"origin":[20158,12514],"at":1576933,"cast":4948,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(1576933);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20159,12514]}),assert.AssertionError);
   const views=[[1576932,0,0,0],[1576933,1,1,1],[1578382,1,1,1],[1578383,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
