// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_brick','flights',{"at":1227783,"views":[[1227532,0,0,0],[1227533,1,0,0],[1227783,1,0,0],[1228032,1,0,0],[1228033,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_brick" && r.cast===1112 && r.handle===1073750936);
   const expected={"key":"item_brick","actor":1,"target":-1,"attack":false,"head":[15167.977443609023,15526.406015037594],"tail":[14977.179104477613,15361.731343283582],"cast":1112,"handle":1073750936,"from":1227533,"targetHandle":11849082};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073750937}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_brick','casts',{"at":1227567,"views":[[1227566,0,0,0],[1227567,1,1,1],[1229016,1,1,1],[1229017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_brick" && r.cast===1112 && r.actor===1);
   const expected={"key":"item_brick","item":true,"actor":1,"point":[14903,15298],"aim":[15415,15739],"origin":[14903,15298],"at":1227567,"cast":1112,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14904,15298]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165769863':[
  ['item_brick','hits',{"at":1325833,"views":[[1325832,0,0,0],[1325833,1,1,1],[1326192,1,1,1],[1326193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_brick" && r.at===1325833 && r.actor===3 && r.target===9);
   const expected={"key":"item_brick","actor":3,"at":1325833,"target":9,"point":[16690,17027],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16691,17027]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
