// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_berserkers_sabatons','casts',{"at":2714467,"views":[[2714466,0,0,0],[2714467,1,1,1],[2715916,1,1,1],[2715917,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_berserkers_sabatons" && r.cast===4205 && r.actor===6);
   const expected={"key":"item_berserkers_sabatons","item":true,"actor":6,"point":[10924,11694],"aim":null,"origin":[10924,11694],"at":2714467,"cast":4205,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10925,11694]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_berserkers_sabatons','hits',{"at":2714500,"views":[[2714499,0,0,0],[2714500,1,1,1],[2714859,1,1,1],[2714860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_berserkers_sabatons" && r.at===2714500 && r.actor===6 && r.target===6);
   const expected={"key":"item_berserkers_sabatons","actor":6,"at":2714500,"target":6,"point":[10924,11694],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10925,11694]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
