// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['drow_ranger_multishot','hits',{"at":204100,"views":[[204099,0,0,0],[204100,1,1,1],[204459,1,1,1],[204460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="drow_ranger_multishot" && r.at===204100 && r.actor===1 && r.target===6);
   const expected={"key":"drow_ranger_multishot","actor":1,"at":204100,"target":6,"point":[22804,14001],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22805,14001]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['drow_ranger_frost_arrows','hits',{"at":2565400,"views":[[2565399,0,0,0],[2565400,1,1,1],[2565759,1,1,1],[2565760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="drow_ranger_frost_arrows" && r.at===2565400 && r.actor===0 && r.target===9);
   const expected={"key":"drow_ranger_frost_arrows","actor":0,"at":2565400,"target":9,"point":[17780,17076],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17781,17076]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249957':[
  ['drow_ranger_glacier','hits',{"at":4626967,"views":[[4626966,0,0,0],[4626967,1,1,0],[4627326,1,1,0],[4627327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="drow_ranger_glacier" && r.at===4626967 && r.actor===2 && r.target===2);
   const expected={"key":"drow_ranger_glacier","actor":2,"at":4626967,"target":2,"point":[21215,20400],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21216,20400]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
