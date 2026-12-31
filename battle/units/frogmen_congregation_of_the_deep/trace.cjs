// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['frogmen_congregation_of_the_deep','hits',{"at":2464333,"views":[[2464332,0,0,0],[2464333,1,0,0],[2464692,1,0,0],[2464693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="frogmen_congregation_of_the_deep" && r.at===2464333 && r.actor===-1 && r.target===7);
   const expected={"key":"frogmen_congregation_of_the_deep","actor":-1,"at":2464333,"target":7,"point":[16593,11208],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16594,11208]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
