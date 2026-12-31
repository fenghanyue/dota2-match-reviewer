// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['necronomicon_warrior_last_will','hits',{"at":4352967,"views":[[4352966,0,0,0],[4352967,1,0,0],[4353326,1,0,0],[4353327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="necronomicon_warrior_last_will" && r.at===4352967 && r.actor===-1 && r.target===9);
   const expected={"key":"necronomicon_warrior_last_will","actor":-1,"at":4352967,"target":9,"point":[21633,19968],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21634,19968]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
