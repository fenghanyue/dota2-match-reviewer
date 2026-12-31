// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_dismember','casts',{"at":499367,"views":[[499366,0,0,0],[499367,1,1,1],[500126,1,1,1],[500127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pudge_dismember" && r.cast===451 && r.actor===7);
   const expected={"key":"pudge_dismember","item":false,"actor":7,"point":[15756,15672],"aim":[15562,15767],"origin":[15756,15672],"at":499367,"cast":451,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15757,15672]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','casts',{"at":102800,"views":[[102799,0,0,0],[102800,1,1,1],[103559,1,1,1],[103560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pudge_meat_hook" && r.cast===64 && r.actor===7);
   const expected={"key":"pudge_meat_hook","item":false,"actor":7,"point":[19291,9865],"aim":null,"origin":[19291,9865],"at":102800,"cast":64,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19292,9865]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_rot','casts',{"at":98100,"views":[[98099,0,0,0],[98100,1,1,1],[98859,1,1,1],[98860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pudge_rot" && r.cast===58 && r.actor===7);
   const expected={"key":"pudge_rot","item":false,"actor":7,"point":[19074.6992481203,9610.45112781955],"aim":null,"origin":[19068,9604],"at":98100,"cast":58,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19069,9604]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
