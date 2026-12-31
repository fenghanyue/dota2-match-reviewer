// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['tinker_deploy_turrets','hits',{"at":826067,"views":[[826066,0,0,0],[826067,1,1,1],[826426,1,1,1],[826427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tinker_deploy_turrets" && r.at===826067 && r.actor===3 && r.target===5);
   const expected={"key":"tinker_deploy_turrets","actor":3,"at":826067,"target":5,"point":[17306,10185],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17307,10185]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_laser','hits',{"at":59667,"views":[[59666,0,0,0],[59667,1,1,1],[60026,1,1,1],[60027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tinker_laser" && r.at===59667 && r.actor===3 && r.target===8);
   const expected={"key":"tinker_laser","actor":3,"at":59667,"target":8,"point":[16379,16316],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16380,16316]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','hits',{"at":58800,"views":[[58799,0,0,0],[58800,1,1,1],[59159,1,1,1],[59160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tinker_march_of_the_machines" && r.at===58800 && r.actor===3 && r.target===8);
   const expected={"key":"tinker_march_of_the_machines","actor":3,"at":58800,"target":8,"point":[16400,16220],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16401,16220]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_warp_grenade','hits',{"at":1119900,"views":[[1119899,0,0,0],[1119900,1,1,0],[1120259,1,1,0],[1120260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tinker_warp_grenade" && r.at===1119900 && r.actor===3 && r.target===6);
   const expected={"key":"tinker_warp_grenade","actor":3,"at":1119900,"target":6,"point":[11942,22948],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11943,22948]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
