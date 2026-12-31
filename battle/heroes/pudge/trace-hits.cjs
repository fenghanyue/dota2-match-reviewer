// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_dismember','hits',{"at":499367,"views":[[499366,0,0,0],[499367,1,1,1],[499726,1,1,1],[499727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pudge_dismember" && r.at===499367 && r.actor===7 && r.target===3);
   const expected={"key":"pudge_dismember","actor":7,"at":499367,"target":3,"point":[15562,15767],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15563,15767]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','hits',{"at":102800,"views":[[102799,0,0,0],[102800,1,1,1],[103159,1,1,1],[103160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pudge_meat_hook" && r.at===102800 && r.actor===7 && r.target===4);
   const expected={"key":"pudge_meat_hook","actor":7,"at":102800,"target":4,"point":[19350,9972],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19351,9972]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_rot','hits',{"at":98100,"views":[[98099,0,0,0],[98100,1,1,1],[98459,1,1,1],[98460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pudge_rot" && r.at===98100 && r.actor===7 && r.target===0);
   const expected={"key":"pudge_rot","actor":7,"at":98100,"target":0,"point":[19041,9476],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19042,9476]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
