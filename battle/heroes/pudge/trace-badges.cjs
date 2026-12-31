// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_dismember','badges',{"at":570700,"views":[[570699,0,0,0],[570700,1,1,1],[573466,1,1,1],[573467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pudge_dismember");
   const status=statuses[0].find(s=>s.skill==="pudge_dismember" && s.kind==="modifier_pudge_dismember" && s.from===570.7);
   assert.ok(status);
   const interval={"from":570.7,"end":573.467,"target":0,"expectedEnd":573.45,"kind":"modifier_pudge_dismember","skill":"pudge_dismember","mask":15,"flags":0,"removed":573.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_dismember","skill":"pudge_dismember","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_flesh_heap','badges',{"at":1201333,"views":[[1201332,0,0,0],[1201333,1,1,1],[1207466,1,1,1],[1207467,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_pudge_flesh_heap_block");
   const status=statuses[3].find(s=>s.skill==="pudge_flesh_heap" && s.kind==="modifier_pudge_flesh_heap_block" && s.from===1201.333);
   assert.ok(status);
   const interval={"from":1201.333,"end":1207.467,"target":3,"expectedEnd":1208.816,"kind":"modifier_pudge_flesh_heap_block","skill":"pudge_flesh_heap","mask":15,"flags":0,"removed":1207.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_flesh_heap_block","skill":"pudge_flesh_heap","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','badges',{"at":1927834,"views":[[1927833,0,0,0],[1927834,1,0,1],[1928599,1,0,1],[1928600,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_pudge_meat_hook");
   const status=statuses[1].find(s=>s.skill==="pudge_meat_hook" && s.kind==="modifier_pudge_meat_hook" && s.from===1927.834);
   assert.ok(status);
   const interval={"from":1927.834,"end":1928.6,"target":1,"expectedEnd":null,"kind":"modifier_pudge_meat_hook","skill":"pudge_meat_hook","mask":15,"flags":16,"removed":1928.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_meat_hook","skill":"pudge_meat_hook","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_rot','badges',{"at":98100,"views":[[98099,0,0,0],[98100,1,1,1],[99232,0,0,0],[99233,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pudge_rot");
   const status=statuses[0].find(s=>s.skill==="pudge_rot" && s.kind==="modifier_pudge_rot" && s.from===98.1 && s.auraSerial===2776);
   assert.ok(status);
   const interval={"from":98.1,"end":99.233,"target":0,"expectedEnd":98.6,"kind":"modifier_pudge_rot","skill":"pudge_rot","mask":15,"flags":8,"removed":99.233,"auraSerial":2776};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_rot","skill":"pudge_rot","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166799954':[
  ['pudge_innate_graft_flesh','badges',{"at":1480800,"views":[[1480799,0,0,0],[1480800,1,1,1],[1484832,1,1,1],[1484833,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pudge_innate_graft_flesh");
   const status=statuses[0].find(s=>s.skill==="pudge_innate_graft_flesh" && s.kind==="modifier_pudge_innate_graft_flesh" && s.from===1480.8);
   assert.ok(status);
   const interval={"from":1480.8,"end":1484.833,"target":0,"expectedEnd":null,"kind":"modifier_pudge_innate_graft_flesh","skill":"pudge_innate_graft_flesh","mask":15,"flags":0,"removed":1484.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_innate_graft_flesh","skill":"pudge_innate_graft_flesh","rank":5,"benefit":null};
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
