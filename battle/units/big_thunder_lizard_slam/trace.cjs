// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['big_thunder_lizard_slam','badges',{"at":1485700,"views":[[1485699,0,0,0],[1485700,1,0,0],[1487699,1,0,0],[1487700,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_big_thunder_lizard_slam");
   const status=statuses[5].find(s=>s.skill==="big_thunder_lizard_slam" && s.kind==="modifier_big_thunder_lizard_slam" && s.from===1485.7);
   assert.ok(status);
   const interval={"from":1485.7,"end":1487.7,"target":5,"expectedEnd":1487.7,"kind":"modifier_big_thunder_lizard_slam","skill":"big_thunder_lizard_slam","mask":15,"flags":0,"removed":1488.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_big_thunder_lizard_slam","skill":"big_thunder_lizard_slam","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['big_thunder_lizard_slam','hits',{"at":898233,"views":[[898232,0,0,0],[898233,1,0,0],[898592,1,0,0],[898593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="big_thunder_lizard_slam" && r.at===898233 && r.actor===-1 && r.target===8);
   const expected={"key":"big_thunder_lizard_slam","actor":-1,"at":898233,"target":8,"point":[17054,22186],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17055,22186]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
