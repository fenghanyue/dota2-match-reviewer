// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['item_gungir','badges',{"at":1651500,"views":[[1651499,0,0,0],[1651500,1,1,1],[1653499,1,0,1],[1653500,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_gungnir_debuff");
   const status=statuses[0].find(s=>s.skill==="item_gungir" && s.kind==="modifier_gungnir_debuff" && s.from===1651.5);
   assert.ok(status);
   const interval={"from":1651.5,"end":1653.5,"target":0,"expectedEnd":1653.5,"kind":"modifier_gungnir_debuff","skill":"item_gungir","mask":15,"flags":2,"removed":1653.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_gungnir_debuff","skill":"item_gungir","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_gungir','flights',{"at":1632200,"views":[[1631932,0,0,0],[1631933,1,0,0],[1632200,1,0,0],[1632466,1,0,0],[1632467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_gungir" && r.cast===1301 && r.handle===1073754507);
   const expected={"key":"item_gungir","actor":6,"target":3,"attack":false,"head":[10854.03007518797,18870.684210526317],"tail":[11192.375939849624,18918.654135338347],"cast":1301,"handle":1073754507,"from":1631933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073754508}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_gungir','casts',{"at":1631933,"views":[[1631932,0,0,0],[1631933,1,0,1],[1633382,1,0,1],[1633383,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_gungir" && r.cast===1301 && r.actor===6);
   const expected={"key":"item_gungir","item":true,"actor":6,"point":[11356,18942],"aim":[10370,18802],"origin":[11356,18942],"at":1631933,"cast":1301,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11357,18942]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
