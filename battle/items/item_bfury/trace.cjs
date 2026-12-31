// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_bfury','hits',{"at":1139833,"views":[[1139832,0,0,0],[1139833,1,1,1],[1140192,1,1,1],[1140193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_bfury" && r.at===1139833 && r.actor===5 && r.target===1);
   const expected={"key":"item_bfury","actor":5,"at":1139833,"target":1,"point":[14451,22328],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14452,22328]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['item_bfury','casts',{"at":1210033,"views":[[1210032,0,0,0],[1210033,1,1,0],[1211482,1,1,0],[1211483,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_bfury" && r.cast===1067 && r.actor===3);
   const expected={"key":"item_bfury","item":true,"actor":3,"point":[11577,15933],"aim":null,"origin":[11577,15933],"at":1210033,"cast":1067,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11578,15933]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
