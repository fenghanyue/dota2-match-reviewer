// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['roshan_slam','badges',{"at":1837267,"views":[[1837266,0,0,0],[1837267,1,0,0],[1841266,1,0,0],[1841267,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_roshan_slam");
   const status=statuses[1].find(s=>s.skill==="roshan_slam" && s.kind==="modifier_roshan_slam" && s.from===1837.267);
   assert.ok(status);
   const interval={"from":1837.267,"end":1841.267,"target":1,"expectedEnd":1841.267,"kind":"modifier_roshan_slam","skill":"roshan_slam","mask":5,"flags":0,"removed":1841.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_roshan_slam","skill":"roshan_slam","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['roshan_slam','hits',{"at":1837267,"views":[[1837266,0,0,0],[1837267,1,0,0],[1837626,1,0,0],[1837627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="roshan_slam" && r.at===1837267 && r.actor===-1 && r.target===4);
   const expected={"key":"roshan_slam","actor":-1,"at":1837267,"target":4,"point":[13438,18602],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13439,18602]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
