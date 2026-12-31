// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['item_dagon_4','casts',{"at":1444833,"views":[[1444832,0,0,0],[1444833,1,0,0],[1446282,1,0,0],[1446283,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_dagon_4" && r.cast===1796 && r.actor===4);
   const expected={"key":"item_dagon_4","item":true,"actor":4,"point":[14513,14718],"aim":[14603,14883],"origin":[14513,14718],"at":1444833,"cast":1796,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14514,14718]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_dagon_4','hits',{"at":1444833,"views":[[1444832,0,0,0],[1444833,1,1,1],[1445192,1,1,1],[1445193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_dagon_4" && r.at===1444833 && r.actor===4 && r.target===6);
   const expected={"key":"item_dagon_4","actor":4,"at":1444833,"target":6,"point":[14603,14883],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14604,14883]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
