// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['broodmother_spawn_spiderlings','hits',{"at":680633,"views":[[680632,0,0,0],[680633,1,1,1],[680992,1,1,1],[680993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="broodmother_spawn_spiderlings" && r.at===680633 && r.actor===8 && r.target===2);
   const expected={"key":"broodmother_spawn_spiderlings","actor":8,"at":680633,"target":2,"point":[17107,17355],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17108,17355]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['broodmother_sticky_snare','hits',{"at":4703733,"views":[[4703732,0,0,0],[4703733,1,1,0],[4704092,1,1,0],[4704093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="broodmother_sticky_snare" && r.at===4703733 && r.actor===0 && r.target===8);
   const expected={"key":"broodmother_sticky_snare","actor":0,"at":4703733,"target":8,"point":[23214,18964],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[23215,18964]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
