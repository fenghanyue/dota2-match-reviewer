// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['item_hydras_breath','hits',{"at":1237733,"views":[[1237732,0,0,0],[1237733,1,1,1],[1238092,1,1,0],[1238093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_hydras_breath" && r.at===1237733 && r.actor===6 && r.target===1);
   const expected={"key":"item_hydras_breath","actor":6,"at":1237733,"target":1,"point":[9725,20891],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9726,20891]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_hydras_breath','badges',{"at":1912700,"views":[[1912699,0,0,0],[1912700,1,1,1],[1915699,1,1,1],[1915700,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_hydras_breath_poison");
   const status=statuses[5].find(s=>s.skill==="item_hydras_breath" && s.kind==="modifier_item_hydras_breath_poison" && s.from===1912.7);
   assert.ok(status);
   const interval={"from":1912.7,"end":1915.7,"target":5,"expectedEnd":1915.7,"kind":"modifier_item_hydras_breath_poison","skill":"item_hydras_breath","mask":15,"flags":0,"removed":1915.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_hydras_breath_poison","skill":"item_hydras_breath","rank":5,"benefit":false};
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
