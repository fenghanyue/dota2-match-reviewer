// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['item_dagon_2','casts',{"at":1085133,"views":[[1085132,0,0,0],[1085133,1,1,1],[1086582,1,1,1],[1086583,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_dagon_2" && r.cast===1258 && r.actor===4);
   const expected={"key":"item_dagon_2","item":true,"actor":4,"point":[16591,9890],"aim":[16934,9910],"origin":[16591,9890],"at":1085133,"cast":1258,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16592,9890]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_dagon_2','hits',{"at":1085133,"views":[[1085132,0,0,0],[1085133,1,1,1],[1085492,1,1,1],[1085493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_dagon_2" && r.at===1085133 && r.actor===4 && r.target===6);
   const expected={"key":"item_dagon_2","actor":4,"at":1085133,"target":6,"point":[16934,9910],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16935,9910]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
