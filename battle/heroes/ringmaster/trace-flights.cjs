// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_impalement','flights',{"at":2500,"views":[[2066,0,0,0],[2067,1,1,0],[2500,1,1,0],[2932,1,1,0],[2933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ringmaster_impalement" && r.cast===2 && r.handle===9);
   const expected={"key":"ringmaster_impalement","actor":3,"target":-1,"attack":false,"head":[17216.8355964,15285.664907],"tail":[17025.015404399997,15024.549947],"cast":2,"handle":9,"from":2067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:10}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_strongman_tonic','flights',{"at":216500,"views":[[216399,0,0,0],[216400,1,1,0],[216500,1,1,0],[216599,1,1,0],[216600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ringmaster_strongman_tonic" && r.cast===133 && r.handle===1073743129);
   const expected={"key":"ringmaster_strongman_tonic","actor":3,"target":1,"attack":false,"head":[22096,10371],"tail":[21984,10453],"cast":133,"handle":1073743129,"from":216400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073743130}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_wheel','flights',{"at":518500,"views":[[518199,0,0,0],[518200,1,1,0],[518500,1,1,0],[518799,1,1,0],[518800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ringmaster_wheel" && r.cast===398 && r.handle===3355);
   const expected={"key":"ringmaster_wheel","actor":3,"target":-1,"attack":false,"head":[22938.675929,11845.85434],"tail":[22981.1183858,11560.998868],"cast":398,"handle":3355,"from":518200,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:3356}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
