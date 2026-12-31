// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['drow_ranger_multishot','flights',{"at":203866,"views":[[203632,0,0,0],[203633,1,0,0],[203866,1,0,0],[204099,1,0,0],[204100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="drow_ranger_multishot" && r.cast===493 && r.handle===1361);
   const expected={"key":"drow_ranger_multishot","actor":1,"target":-1,"attack":false,"head":[22733.34282479,13573.2997735],"tail":[22627.988,13289.3125],"cone":[22627.988,13289.3125,90,90],"cast":493,"handle":1361,"from":203633,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1362}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_wave_of_silence','flights',{"at":675500,"views":[[675299,0,0,0],[675300,1,0,0],[675500,1,0,0],[675699,1,0,0],[675700,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="drow_ranger_wave_of_silence" && r.cast===1925 && r.handle===4995);
   const expected={"key":"drow_ranger_wave_of_silence","actor":1,"target":-1,"attack":false,"head":[22806.755512,12963.871319999998],"tail":[22898.45,12574.523],"cone":[22898.45,12574.523,250,250],"cast":1925,"handle":4995,"from":675300,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:4996}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['drow_ranger_frost_arrows','flights',{"at":2146150,"views":[[2146099,0,0,0],[2146100,1,0,0],[2146150,1,0,0],[2146199,1,0,0],[2146200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="drow_ranger_frost_arrows" && r.cast===-1 && r.handle===1073757929);
   const expected={"key":"drow_ranger_frost_arrows","actor":-1,"target":-1,"attack":false,"head":[15462.134328358208,8632.910447761195],"tail":[15389,8615],"cast":-1,"handle":1073757929,"from":2146100,"targetHandle":6195571};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073757930}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
