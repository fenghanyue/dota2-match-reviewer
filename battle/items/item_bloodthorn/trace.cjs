// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_bloodthorn','casts',{"at":2836900,"views":[[2836899,0,0,0],[2836900,1,1,1],[2838349,1,1,1],[2838350,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_bloodthorn" && r.cast===2635 && r.actor===0);
   const expected={"key":"item_bloodthorn","item":true,"actor":0,"point":[11994,12117],"aim":[12006,12179],"origin":[11994,12117],"at":2836900,"cast":2635,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11995,12117]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_bloodthorn','hits',{"at":2837034,"views":[[2837033,0,0,0],[2837034,1,1,1],[2837393,1,1,1],[2837394,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_bloodthorn" && r.at===2837034 && r.actor===0 && r.target===6);
   const expected={"key":"item_bloodthorn","actor":0,"at":2837034,"target":6,"point":[12006,12179],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12007,12179]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_bloodthorn','badges',{"at":2207767,"views":[[2207766,0,0,0],[2207767,1,0,0],[2210832,1,0,0],[2210833,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bloodthorn_debuff");
   const status=statuses[0].find(s=>s.skill==="item_bloodthorn" && s.kind==="modifier_bloodthorn_debuff" && s.from===2207.767);
   assert.ok(status);
   const interval={"from":2207.767,"end":2210.833,"target":0,"expectedEnd":2212.767,"kind":"modifier_bloodthorn_debuff","skill":"item_bloodthorn","mask":15,"flags":4,"removed":2210.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bloodthorn_debuff","skill":"item_bloodthorn","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
