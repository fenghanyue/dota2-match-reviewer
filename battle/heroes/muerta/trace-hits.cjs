// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['muerta_dead_shot','hits',{"at":84667,"views":[[84666,0,0,0],[84667,1,1,1],[85026,1,1,1],[85027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="muerta_dead_shot" && r.at===84667 && r.actor===7 && r.target===2);
   const expected={"key":"muerta_dead_shot","actor":7,"at":84667,"target":2,"point":[10301,21157],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10302,21157]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_gunslinger','hits',{"at":220633,"views":[[220632,0,0,0],[220633,1,1,1],[220992,1,1,1],[220993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="muerta_gunslinger" && r.at===220633 && r.actor===7 && r.target===2);
   const expected={"key":"muerta_gunslinger","actor":7,"at":220633,"target":2,"point":[10212,20966],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10213,20966]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_the_calling','hits',{"at":1016200,"views":[[1016199,0,0,0],[1016200,1,1,1],[1016559,1,1,1],[1016560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="muerta_the_calling" && r.at===1016200 && r.actor===7 && r.target===3);
   const expected={"key":"muerta_the_calling","actor":7,"at":1016200,"target":3,"point":[14318,20953],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14319,20953]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['muerta_spectral_slug','hits',{"at":2065167,"views":[[2065166,0,0,0],[2065167,1,1,1],[2065526,1,1,1],[2065527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="muerta_spectral_slug" && r.at===2065167 && r.actor===6 && r.target===0);
   const expected={"key":"muerta_spectral_slug","actor":6,"at":2065167,"target":0,"point":[13380,13890],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13381,13890]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
