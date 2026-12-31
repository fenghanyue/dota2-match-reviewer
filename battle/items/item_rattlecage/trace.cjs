// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_rattlecage','hits',{"at":2051300,"views":[[2051299,0,0,0],[2051300,1,1,1],[2051659,1,1,1],[2051660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_rattlecage" && r.at===2051300 && r.actor===6 && r.target===4);
   const expected={"key":"item_rattlecage","actor":6,"at":2051300,"target":4,"point":[12504,11069],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12505,11069]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_rattlecage','badges',{"at":2251233,"views":[[2251232,0,0,0],[2251233,1,1,1],[2251432,1,1,1],[2251433,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_rattlecage_slow");
   const status=statuses[1].find(s=>s.skill==="item_rattlecage" && s.kind==="modifier_item_rattlecage_slow" && s.from===2251.233);
   assert.ok(status);
   const interval={"from":2251.233,"end":2251.433,"target":1,"expectedEnd":2251.433,"kind":"modifier_item_rattlecage_slow","skill":"item_rattlecage","mask":15,"flags":0,"removed":2251.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_rattlecage_slow","skill":"item_rattlecage","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_rattlecage','flights',{"at":1955550,"views":[[1955466,0,0,0],[1955467,1,0,0],[1955550,1,0,0],[1955632,1,0,0],[1955633,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_rattlecage" && r.cast===-1 && r.handle===1073760243);
   const expected={"key":"item_rattlecage","actor":2,"target":-1,"attack":false,"head":[10108.112781954887,24313.804511278195],"tail":[10183,24350],"cast":-1,"handle":1073760243,"from":1955467,"targetHandle":15615569};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073760244}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
