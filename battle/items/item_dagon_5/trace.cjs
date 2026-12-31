// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['item_dagon_5','casts',{"at":1646200,"views":[[1646199,0,0,0],[1646200,1,1,1],[1647649,1,1,1],[1647650,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_dagon_5" && r.cast===2067 && r.actor===4);
   const expected={"key":"item_dagon_5","item":true,"actor":4,"point":[20932,15920],"aim":[21505,16092],"origin":[20932,15920],"at":1646200,"cast":2067,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20933,15920]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_dagon_5','hits',{"at":1646200,"views":[[1646199,0,0,0],[1646200,1,1,1],[1646559,1,1,1],[1646560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_dagon_5" && r.at===1646200 && r.actor===4 && r.target===7);
   const expected={"key":"item_dagon_5","actor":4,"at":1646200,"target":7,"point":[21505,16092],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21506,16092]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
