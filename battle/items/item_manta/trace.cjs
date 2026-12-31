// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_manta','casts',{"at":1576933,"views":[[1576932,0,0,0],[1576933,1,1,1],[1578382,1,1,1],[1578383,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_manta" && r.cast===4948 && r.actor===1);
   const expected={"key":"item_manta","item":true,"actor":1,"point":[20158,12514],"aim":null,"origin":[20158,12514],"at":1576933,"cast":4948,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20159,12514]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249957':[
  ['item_manta','hits',{"at":4165267,"views":[[4165266,0,0,0],[4165267,1,1,0],[4165626,1,1,0],[4165627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_manta" && r.at===4165267 && r.actor===2 && r.target===2);
   const expected={"key":"item_manta","actor":2,"at":4165267,"target":2,"point":[23927,15346],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[23928,15346]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
