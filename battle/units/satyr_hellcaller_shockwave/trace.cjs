// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['satyr_hellcaller_shockwave','flights',{"at":212833,"views":[[212332,0,0,0],[212333,1,0,0],[212833,1,0,0],[213332,1,0,0],[213333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="satyr_hellcaller_shockwave" && r.cast===-1 && r.handle===1323);
   const expected={"key":"satyr_hellcaller_shockwave","actor":-1,"target":-1,"attack":false,"head":[10982.59315,20307.3624865],"tail":[11240.445238,20321.88753298],"cast":-1,"handle":1323,"from":212333,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1324}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['satyr_hellcaller_shockwave','hits',{"at":233700,"views":[[233699,0,0,0],[233700,1,0,0],[234059,1,0,0],[234060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="satyr_hellcaller_shockwave" && r.at===233700 && r.actor===-1 && r.target===5);
   const expected={"key":"satyr_hellcaller_shockwave","actor":-1,"at":233700,"target":5,"point":[11518,20744],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11519,20744]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522313':[
  ['satyr_hellcaller_shockwave','casts',{"at":869833,"views":[[869832,0,0,0],[869833,1,0,0],[870592,1,0,0],[870593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="satyr_hellcaller_shockwave" && r.cast===1132 && r.actor===-1);
   const expected={"key":"satyr_hellcaller_shockwave","item":false,"actor":-1,"point":[21093,11047],"aim":[21556,10413],"origin":[21093,11047],"at":869833,"cast":1132,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21094,11047]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
