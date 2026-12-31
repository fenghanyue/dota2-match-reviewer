// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165769863':[
  ['roshan_grab_and_throw','badges',{"at":2101200,"views":[[2101199,0,0,0],[2101200,1,0,0],[2102066,1,0,0],[2102067,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_roshan_grab");
   const status=statuses[0].find(s=>s.skill==="roshan_grab_and_throw" && s.kind==="modifier_roshan_grab" && s.from===2101.2);
   assert.ok(status);
   const interval={"from":2101.2,"end":2102.067,"target":0,"expectedEnd":2102.04,"kind":"modifier_roshan_grab","skill":"roshan_grab_and_throw","mask":5,"flags":16,"removed":2102.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_roshan_grab","skill":"roshan_grab_and_throw","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['roshan_grab_and_throw','hits',{"at":2102867,"views":[[2102866,0,0,0],[2102867,1,0,0],[2103226,1,0,0],[2103227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="roshan_grab_and_throw" && r.at===2102867 && r.actor===-1 && r.target===0);
   const expected={"key":"roshan_grab_and_throw","actor":-1,"at":2102867,"target":0,"point":[13744,17737],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13745,17737]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
