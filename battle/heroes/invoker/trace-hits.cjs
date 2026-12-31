// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['invoker_chaos_meteor','hits',{"at":693033,"views":[[693032,0,0,0],[693033,1,1,0],[693392,1,1,0],[693393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="invoker_chaos_meteor" && r.at===693033 && r.actor===0 && r.target===7);
   const expected={"key":"invoker_chaos_meteor","actor":0,"at":693033,"target":7,"point":[17346,16393],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17347,16393]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_cold_snap','hits',{"at":561567,"views":[[561566,0,0,0],[561567,1,1,1],[561926,1,1,1],[561927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="invoker_cold_snap" && r.at===561567 && r.actor===0 && r.target===5);
   const expected={"key":"invoker_cold_snap","actor":0,"at":561567,"target":5,"point":[11013,21994],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11014,21994]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_deafening_blast','hits',{"at":1039333,"views":[[1039332,0,0,0],[1039333,1,1,1],[1039692,1,1,1],[1039693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="invoker_deafening_blast" && r.at===1039333 && r.actor===0 && r.target===9);
   const expected={"key":"invoker_deafening_blast","actor":0,"at":1039333,"target":9,"point":[18259,20111],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18260,20111]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_emp','hits',{"at":1841600,"views":[[1841599,0,0,0],[1841600,1,0,0],[1841959,1,0,0],[1841960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="invoker_emp" && r.at===1841600 && r.actor===0 && r.target===8);
   const expected={"key":"invoker_emp","actor":0,"at":1841600,"target":8,"point":[16357,19417],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16358,19417]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_ice_wall','hits',{"at":818967,"views":[[818966,0,0,0],[818967,1,1,1],[819326,1,1,1],[819327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="invoker_ice_wall" && r.at===818967 && r.actor===0 && r.target===6);
   const expected={"key":"invoker_ice_wall","actor":0,"at":818967,"target":6,"point":[19383,17678],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19384,17678]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_sun_strike','hits',{"at":9633,"views":[[9632,0,0,0],[9633,1,1,1],[9992,1,1,1],[9993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="invoker_sun_strike" && r.at===9633 && r.actor===0 && r.target===6);
   const expected={"key":"invoker_sun_strike","actor":0,"at":9633,"target":6,"point":[14372,16541],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14373,16541]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_tornado','hits',{"at":817700,"views":[[817699,0,0,0],[817700,1,1,1],[818059,1,1,1],[818060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="invoker_tornado" && r.at===817700 && r.actor===0 && r.target===6);
   const expected={"key":"invoker_tornado","actor":0,"at":817700,"target":6,"point":[19561,17869],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19562,17869]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
