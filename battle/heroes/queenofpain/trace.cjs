// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['queenofpain_blink','badges',{"at":1805333,"views":[[1805332,0,0,0],[1805333,1,1,1],[1807099,1,1,1],[1807100,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_silence");
   const status=statuses[7].find(s=>s.skill==="queenofpain_blink" && s.kind==="modifier_silence" && s.from===1805.333);
   assert.ok(status);
   const interval={"from":1805.333,"end":1807.1,"target":7,"expectedEnd":1807.083,"kind":"modifier_silence","skill":"queenofpain_blink","mask":15,"flags":4,"removed":1807.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_silence","skill":"queenofpain_blink","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_scream_of_pain','flights',{"at":65317,"views":[[65266,0,0,0],[65267,1,0,0],[65317,1,0,0],[65366,1,0,0],[65367,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="queenofpain_scream_of_pain" && r.cast===39 && r.handle===1073742086);
   const expected={"key":"queenofpain_scream_of_pain","actor":0,"target":-1,"attack":false,"head":[15990.60606060606,16083.727272727272],"tail":[16030,16061],"cast":39,"handle":1073742086,"from":65267,"targetHandle":2460049};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742087}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_shadow_strike','badges',{"at":650333,"views":[[650332,0,0,0],[650333,1,1,1],[663332,1,1,1],[663333,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_queenofpain_shadow_strike");
   const status=statuses[5].find(s=>s.skill==="queenofpain_shadow_strike" && s.kind==="modifier_queenofpain_shadow_strike" && s.from===650.333);
   assert.ok(status);
   const interval={"from":650.333,"end":663.333,"target":5,"expectedEnd":663.333,"kind":"modifier_queenofpain_shadow_strike","skill":"queenofpain_shadow_strike","mask":15,"flags":0,"removed":663.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_queenofpain_shadow_strike","skill":"queenofpain_shadow_strike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_shadow_strike','flights',{"at":302383,"views":[[301999,0,0,0],[302000,1,0,0],[302383,1,0,0],[302766,1,0,0],[302767,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="queenofpain_shadow_strike" && r.cast===219 && r.handle===1073743860);
   const expected={"key":"queenofpain_shadow_strike","actor":0,"target":9,"attack":false,"head":[16786.345864661653,16630.30827067669],"tail":[16652.716417910447,16538.5223880597],"cast":219,"handle":1073743860,"from":302000,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073743861}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_sonic_wave','badges',{"at":1426000,"views":[[1425999,0,0,0],[1426000,1,1,0],[1426899,1,0,0],[1426900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_queenofpain_sonic_wave_damage");
   const status=statuses[5].find(s=>s.skill==="queenofpain_sonic_wave" && s.kind==="modifier_queenofpain_sonic_wave_damage" && s.from===1426);
   assert.ok(status);
   const interval={"from":1426,"end":1426.9,"target":5,"expectedEnd":1427.4,"kind":"modifier_queenofpain_sonic_wave_damage","skill":"queenofpain_sonic_wave","mask":15,"flags":0,"removed":1426.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_queenofpain_sonic_wave_damage","skill":"queenofpain_sonic_wave","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_sonic_wave','flights',{"at":464100,"views":[[463666,0,0,0],[463667,1,0,0],[464100,1,0,0],[464532,1,0,0],[464533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="queenofpain_sonic_wave" && r.cast===387 && r.handle===3370);
   const expected={"key":"queenofpain_sonic_wave","actor":0,"target":-1,"attack":false,"head":[17009.14101611,17100.2174381],"tail":[16841.27957531,16924.514470100003],"cast":387,"handle":3370,"from":463667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:3371}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_blink','casts',{"at":12100,"views":[[12099,0,0,0],[12100,1,1,1],[12859,1,1,1],[12860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="queenofpain_blink" && r.cast===10 && r.actor===0);
   const expected={"key":"queenofpain_blink","item":false,"actor":0,"point":[16674,15676],"aim":null,"origin":[15694,15420],"at":12100,"cast":10,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15695,15420]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_blink','hits',{"at":1805333,"views":[[1805332,0,0,0],[1805333,1,1,1],[1805692,1,1,1],[1805693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="queenofpain_blink" && r.at===1805333 && r.actor===0 && r.target===7);
   const expected={"key":"queenofpain_blink","actor":0,"at":1805333,"target":7,"point":[12409,9580],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12410,9580]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_scream_of_pain','casts',{"at":65267,"views":[[65266,0,0,0],[65267,1,1,1],[66026,1,1,1],[66027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="queenofpain_scream_of_pain" && r.cast===39 && r.actor===0);
   const expected={"key":"queenofpain_scream_of_pain","item":false,"actor":0,"point":[16030,16061],"aim":null,"origin":[16030,16061],"at":65267,"cast":39,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16031,16061]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_scream_of_pain','hits',{"at":65833,"views":[[65832,0,0,0],[65833,1,1,1],[66192,1,1,1],[66193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="queenofpain_scream_of_pain" && r.at===65833 && r.actor===0 && r.target===9);
   const expected={"key":"queenofpain_scream_of_pain","actor":0,"at":65833,"target":9,"point":[16331,16523],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16332,16523]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_shadow_strike','casts',{"at":301967,"views":[[301966,0,0,0],[301967,1,1,1],[302726,1,1,1],[302727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="queenofpain_shadow_strike" && r.cast===219 && r.actor===0);
   const expected={"key":"queenofpain_shadow_strike","item":false,"actor":0,"point":[16503,16434],"aim":[16881,16702],"origin":[16503,16434],"at":301967,"cast":219,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16504,16434]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_shadow_strike','hits',{"at":302733,"views":[[302732,0,0,0],[302733,1,1,1],[303092,1,1,1],[303093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="queenofpain_shadow_strike" && r.at===302733 && r.actor===0 && r.target===9);
   const expected={"key":"queenofpain_shadow_strike","actor":0,"at":302733,"target":9,"point":[17060,16816],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17061,16816]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_sonic_wave','casts',{"at":463633,"views":[[463632,0,0,0],[463633,1,1,1],[464392,1,1,1],[464393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="queenofpain_sonic_wave" && r.cast===387 && r.actor===0);
   const expected={"key":"queenofpain_sonic_wave","item":false,"actor":0,"point":[16706,16783],"aim":null,"origin":[16706,16783],"at":463633,"cast":387,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16707,16783]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['queenofpain_sonic_wave','hits',{"at":463900,"views":[[463899,0,0,0],[463900,1,1,1],[464259,1,1,1],[464260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="queenofpain_sonic_wave" && r.at===463900 && r.actor===0 && r.target===9);
   const expected={"key":"queenofpain_sonic_wave","actor":0,"at":463900,"target":9,"point":[17115,17103],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17116,17103]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
