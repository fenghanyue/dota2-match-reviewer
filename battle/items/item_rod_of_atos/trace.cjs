// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_rod_of_atos','casts',{"at":1580667,"views":[[1580666,0,0,0],[1580667,1,1,1],[1582116,1,1,1],[1582117,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_rod_of_atos" && r.cast===1411 && r.actor===4);
   const expected={"key":"item_rod_of_atos","item":true,"actor":4,"point":[15546,15936],"aim":[16387,16256],"origin":[15546,15936],"at":1580667,"cast":1411,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15547,15936]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['item_rod_of_atos','badges',{"at":2252733,"views":[[2252732,0,0,0],[2252733,1,0,1],[2253799,1,0,0],[2253800,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_rod_of_atos_debuff");
   const status=statuses[5].find(s=>s.skill==="item_rod_of_atos" && s.kind==="modifier_rod_of_atos_debuff" && s.from===2252.733);
   assert.ok(status);
   const interval={"from":2252.733,"end":2253.8,"target":5,"expectedEnd":2254.733,"kind":"modifier_rod_of_atos_debuff","skill":"item_rod_of_atos","mask":15,"flags":2,"removed":2253.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_rod_of_atos_debuff","skill":"item_rod_of_atos","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_rod_of_atos','flights',{"at":2252350,"views":[[2251933,0,0,0],[2251934,1,0,0],[2252350,1,0,0],[2252766,1,0,0],[2252767,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_rod_of_atos" && r.cast===3522 && r.handle===1073763276);
   const expected={"key":"item_rod_of_atos","actor":3,"target":5,"attack":false,"head":[13216.545454545454,9951.545454545454],"tail":[12875.157894736842,9973.060150375939],"cast":3522,"handle":1073763276,"from":2251934,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073763277}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
