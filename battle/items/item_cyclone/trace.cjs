// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_cyclone','badges',{"at":2051732,"views":[[2049232,0,0,0],[2049233,0,0,0],[2051732,1,1,1],[2051733,0,0,0]],"slot":9},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(9)||[]).filter(r=>r.key==="modifier_eul_cyclone");
   const status=statuses[9].find(s=>s.skill==="item_cyclone" && s.kind==="modifier_eul_cyclone" && s.from===2049.233);
   assert.ok(status);
   const interval={"from":2049.233,"end":2051.733,"target":9,"expectedEnd":2051.733,"kind":"modifier_eul_cyclone","skill":"item_cyclone","mask":15,"flags":16,"removed":2051.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_eul_cyclone","skill":"item_cyclone","rank":1,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_cyclone','casts',{"at":2049233,"views":[[2049232,0,0,0],[2049233,1,1,1],[2050682,1,1,1],[2050683,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_cyclone" && r.cast===3055 && r.actor===9);
   const expected={"key":"item_cyclone","item":true,"actor":9,"point":[16676.492537313432,14126.925373134329],"aim":null,"origin":[16677,14132],"at":2049233,"cast":3055,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16678,14132]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['item_cyclone','hits',{"at":5146001,"views":[[5146000,0,0,0],[5146001,1,1,0],[5146360,1,1,0],[5146361,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_cyclone" && r.at===5146001 && r.actor===4 && r.target===8);
   const expected={"key":"item_cyclone","actor":4,"at":5146001,"target":8,"point":[18185,18776],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18186,18776]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
