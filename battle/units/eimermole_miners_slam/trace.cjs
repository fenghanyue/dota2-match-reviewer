// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['eimermole_miners_slam','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_eimermole_miners_slam_slow");
   const status=statuses[0].find(s=>s.skill==="eimermole_miners_slam" && s.kind==="modifier_eimermole_miners_slam_slow" && s.from===1314.1);
   assert.ok(status);
   const interval={"from":1314.1,"end":1314.3,"target":0,"expectedEnd":1314.3,"kind":"modifier_eimermole_miners_slam_slow","skill":"eimermole_miners_slam","mask":5,"flags":0,"removed":1314.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_eimermole_miners_slam_slow","skill":"eimermole_miners_slam","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1314100);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1314099,0,0,0],[1314100,1,0,0],[1314299,1,0,0],[1314300,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['eimermole_miners_slam','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="eimermole_miners_slam" && r.at===1314100 && r.actor===-1 && r.target===0);
   const expected={"key":"eimermole_miners_slam","actor":-1,"at":1314100,"target":0,"point":[14964,12391],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(1314100);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14965,12391]}),assert.AssertionError);
   const views=[[1314099,0,0,0],[1314100,1,0,0],[1314459,1,0,0],[1314460,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
