// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_ethereal_blade','casts',{"at":1589900,"views":[[1589899,0,0,0],[1589900,1,1,1],[1591349,1,0,1],[1591350,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_ethereal_blade" && r.cast===1501 && r.actor===6);
   const expected={"key":"item_ethereal_blade","item":true,"actor":6,"point":[16596.57894736842,16373.556390977443],"aim":[16042,15977],"origin":[16607,16381],"at":1589900,"cast":1501,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16608,16381]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_ethereal_blade','hits',{"at":1590400,"views":[[1590399,0,0,0],[1590400,1,1,1],[1590759,1,1,1],[1590760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_ethereal_blade" && r.at===1590400 && r.actor===6 && r.target===0);
   const expected={"key":"item_ethereal_blade","actor":6,"at":1590400,"target":0,"point":[16042,15977],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16043,15977]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_ethereal_blade','badges',{"at":3648799,"views":[[3644799,0,0,0],[3644800,0,0,0],[3648799,1,1,1],[3648800,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_ethereal_blade_ethereal");
   const status=statuses[1].find(s=>s.skill==="item_ethereal_blade" && s.kind==="modifier_item_ethereal_blade_ethereal" && s.from===3644.8);
   assert.ok(status);
   const interval={"from":3644.8,"end":3648.8,"target":1,"expectedEnd":3648.8,"kind":"modifier_item_ethereal_blade_ethereal","skill":"item_ethereal_blade","mask":15,"flags":0,"removed":3648.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_ethereal_blade_ethereal","skill":"item_ethereal_blade","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_ethereal_blade','flights',{"at":3627184,"views":[[3626733,0,0,0],[3626734,1,0,0],[3627184,1,0,0],[3627633,1,0,0],[3627634,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_ethereal_blade" && r.cast===9696 && r.handle===1073777761);
   const expected={"key":"item_ethereal_blade","actor":1,"target":8,"attack":false,"head":[20587.375939849626,21412.924812030076],"tail":[20587,21161.582089552237],"cast":9696,"handle":1073777761,"from":3626734,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073777762}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
