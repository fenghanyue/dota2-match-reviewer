// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['bex_cosmic_horrors','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bex_cosmic_horrors" && r.at===67967 && r.actor===4 && r.target===5);
   const expected={"key":"bex_cosmic_horrors","actor":4,"at":67967,"target":5,"point":[10125,21411],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(67967);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10126,21411]}),assert.AssertionError);
   const views=[[67966,0,0,0],[67967,1,1,1],[68326,1,1,1],[68327,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_eldritch_grasp','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bex_eldritch_grasp" && r.at===861300 && r.actor===4 && r.target===9);
   const expected={"key":"bex_eldritch_grasp","actor":4,"at":861300,"target":9,"point":[19986,16222],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(861300);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19987,16222]}),assert.AssertionError);
   const views=[[861299,0,0,0],[861300,1,1,1],[861659,1,1,1],[861660,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_shriek','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bex_shriek" && r.at===92667 && r.actor===4 && r.target===5);
   const expected={"key":"bex_shriek","actor":4,"at":92667,"target":5,"point":[11285,22119],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(92667);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11286,22119]}),assert.AssertionError);
   const views=[[92666,0,0,0],[92667,1,0,1],[93026,1,0,1],[93027,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
