// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_crippling_crossbow','badges',{"at":1424100,"views":[[1424099,0,0,0],[1424100,1,1,1],[1428099,1,1,1],[1428100,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_item_crippling_crossbow");
   const status=statuses[6].find(s=>s.skill==="item_crippling_crossbow" && s.kind==="modifier_item_crippling_crossbow" && s.from===1424.1);
   assert.ok(status);
   const interval={"from":1424.1,"end":1428.1,"target":6,"expectedEnd":1428.1,"kind":"modifier_item_crippling_crossbow","skill":"item_crippling_crossbow","mask":15,"flags":0,"removed":1428.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_crippling_crossbow","skill":"item_crippling_crossbow","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_crippling_crossbow','flights',{"at":1423900,"views":[[1423632,0,0,0],[1423633,1,0,0],[1423900,1,0,0],[1424166,1,0,0],[1424167,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_crippling_crossbow" && r.cast===4452 && r.handle===1073752504);
   const expected={"key":"item_crippling_crossbow","actor":3,"target":6,"attack":false,"head":[14268,14164],"tail":[14065.037313432837,14313.283582089553],"cast":4452,"handle":1073752504,"from":1423633,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073752505}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_crippling_crossbow','casts',{"at":1423633,"views":[[1423632,0,0,0],[1423633,1,1,1],[1425082,1,1,1],[1425083,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_crippling_crossbow" && r.cast===4452 && r.actor===3);
   const expected={"key":"item_crippling_crossbow","item":true,"actor":3,"point":[13967,14386],"aim":[14544,13962],"origin":[13967,14386],"at":1423633,"cast":4452,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13968,14386]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_crippling_crossbow','hits',{"at":1424100,"views":[[1424099,0,0,0],[1424100,1,1,1],[1424459,1,1,1],[1424460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_crippling_crossbow" && r.at===1424100 && r.actor===3 && r.target===6);
   const expected={"key":"item_crippling_crossbow","actor":3,"at":1424100,"target":6,"point":[14544,13962],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14545,13962]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
