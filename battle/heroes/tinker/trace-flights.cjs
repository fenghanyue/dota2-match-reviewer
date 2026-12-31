// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['tinker_deploy_turrets','flights',{"at":858167,"views":[[857866,0,0,0],[857867,1,0,0],[858167,1,0,0],[858466,1,0,0],[858467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_deploy_turrets" && r.cast===1221 && r.handle===13831);
   const expected={"key":"tinker_deploy_turrets","actor":-1,"target":-1,"attack":false,"head":[9274.073271000001,16758.72414],"tail":[9257.5162542,17082.300828],"cast":1221,"handle":13831,"from":857867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:13832}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_laser','flights',{"at":60083,"views":[[59666,0,0,0],[59667,1,0,0],[60083,1,0,0],[60499,1,0,0],[60500,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_laser" && r.cast===21 && r.handle===1073742145);
   const expected={"key":"tinker_laser","actor":3,"target":8,"attack":false,"head":[16173.631578947368,16202.857142857143],"tail":[16032.315789473685,16123.917293233082],"cast":21,"handle":1073742145,"from":59667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742146}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','flights',{"at":56700,"views":[[55999,0,0,0],[56000,1,0,0],[56700,1,0,0],[57399,1,0,0],[57400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_march_of_the_machines" && r.cast===19 && r.handle===208);
   const expected={"key":"tinker_march_of_the_machines","actor":3,"target":-1,"attack":false,"head":[16458.764509,16671.529948],"tail":[16502.2146202,16757.134194399998],"cast":19,"handle":208,"from":56000,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:209}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_warp_grenade','flights',{"at":1119733,"views":[[1119399,0,0,0],[1119400,1,0,0],[1119733,1,0,0],[1120066,1,0,0],[1120067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_warp_grenade" && r.cast===1802 && r.handle===1073760997);
   const expected={"key":"tinker_warp_grenade","actor":3,"target":6,"attack":false,"head":[11846.283582089553,22845.089552238805],"tail":[11868.746268656716,22506.462686567163],"cast":1802,"handle":1073760997,"from":1119400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073760998}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
