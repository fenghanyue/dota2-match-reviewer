// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_armlet','casts',{"at":1441833,"views":[[1441832,0,0,0],[1441833,1,1,0],[1443282,1,1,0],[1443283,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_armlet" && r.cast===1352 && r.actor===0);
   const expected={"key":"item_armlet","item":true,"actor":0,"point":[12256,17210],"aim":null,"origin":[12256,17210],"at":1441833,"cast":1352,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12257,17210]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_armlet','hits',{"at":1441900,"views":[[1441899,0,0,0],[1441900,1,1,0],[1442259,1,1,0],[1442260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_armlet" && r.at===1441900 && r.actor===0 && r.target===0);
   const expected={"key":"item_armlet","actor":0,"at":1441900,"target":0,"point":[12256,17210],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12257,17210]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
