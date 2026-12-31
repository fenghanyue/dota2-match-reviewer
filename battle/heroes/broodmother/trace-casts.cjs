// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['broodmother_spawn_spiderlings','casts',{"at":629633,"views":[[629632,0,0,0],[629633,1,1,1],[630392,1,1,1],[630393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="broodmother_spawn_spiderlings" && r.cast===503 && r.actor===8);
   const expected={"key":"broodmother_spawn_spiderlings","item":false,"actor":8,"point":[16245,16058],"aim":[16052,16058],"origin":[16245,16058],"at":629633,"cast":503,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16246,16058]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_spin_web','casts',{"at":36633,"views":[[36632,0,0,0],[36633,1,1,1],[37392,1,1,1],[37393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="broodmother_spin_web" && r.cast===15 && r.actor===8);
   const expected={"key":"broodmother_spin_web","item":false,"actor":8,"point":[16524,16328],"aim":null,"origin":[16524,16328],"at":36633,"cast":15,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16525,16328]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['broodmother_sticky_snare','casts',{"at":4688601,"views":[[4688600,0,0,0],[4688601,1,1,1],[4689360,1,1,1],[4689361,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="broodmother_sticky_snare" && r.cast===4346 && r.actor===0);
   const expected={"key":"broodmother_sticky_snare","item":false,"actor":0,"point":[22161,18172],"aim":null,"origin":[22161,18172],"at":4688601,"cast":4346,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22162,18172]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
