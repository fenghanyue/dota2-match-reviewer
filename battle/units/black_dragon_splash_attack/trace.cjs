// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['black_dragon_splash_attack','hits',{"at":2199967,"views":[[2199966,0,0,0],[2199967,1,0,0],[2200326,1,0,0],[2200327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="black_dragon_splash_attack" && r.at===2199967 && r.actor===-1 && r.target===1);
   const expected={"key":"black_dragon_splash_attack","actor":-1,"at":2199967,"target":1,"point":[12090,16424],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12091,16424]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
