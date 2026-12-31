// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249993':[
  ['item_nullifier','casts',{"at":2188200,"views":[[2188199,0,0,0],[2188200,1,1,1],[2189649,1,1,1],[2189650,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_nullifier" && r.cast===2558 && r.actor===2);
   const expected={"key":"item_nullifier","item":true,"actor":2,"point":[17881,22562],"aim":[17846,22518],"origin":[17881,22562],"at":2188200,"cast":2558,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17882,22562]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['item_nullifier','badges',{"at":2806767,"views":[[2806766,0,0,0],[2806767,1,1,1],[2810766,1,1,1],[2810767,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_nullifier_mute");
   const status=statuses[5].find(s=>s.skill==="item_nullifier" && s.kind==="modifier_item_nullifier_mute" && s.from===2806.767);
   assert.ok(status);
   const interval={"from":2806.767,"end":2810.767,"target":5,"expectedEnd":2810.767,"kind":"modifier_item_nullifier_mute","skill":"item_nullifier","mask":15,"flags":0,"removed":2810.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_nullifier_mute","skill":"item_nullifier","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_nullifier','flights',{"at":2806783,"views":[[2806766,0,0,0],[2806767,1,0,0],[2806783,1,0,0],[2806799,1,0,0],[2806800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_nullifier" && r.cast===4983 && r.handle===1073764885);
   const expected={"key":"item_nullifier","actor":3,"target":5,"attack":false,"head":[8321.212121212122,16975.121212121212],"tail":[8312,16995],"cast":4983,"handle":1073764885,"from":2806767,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073764886}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
