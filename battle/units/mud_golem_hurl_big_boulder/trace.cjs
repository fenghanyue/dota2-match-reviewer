// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['mud_golem_hurl_big_boulder','badges',{"at":1268700,"views":[[1268699,0,0,0],[1268700,1,0,0],[1270699,1,0,0],[1270700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="mud_golem_hurl_big_boulder" && s.kind==="modifier_stunned" && s.from===1268.7);
   assert.ok(status);
   const interval={"from":1268.7,"end":1270.7,"target":0,"expectedEnd":1270.7,"kind":"modifier_stunned","skill":"mud_golem_hurl_big_boulder","mask":15,"flags":0,"removed":1270.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"mud_golem_hurl_big_boulder","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mud_golem_hurl_big_boulder','hits',{"at":679333,"views":[[679332,0,0,0],[679333,1,0,0],[679692,1,0,0],[679693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="mud_golem_hurl_big_boulder" && r.at===679333 && r.actor===-1 && r.target===6);
   const expected={"key":"mud_golem_hurl_big_boulder","actor":-1,"at":679333,"target":6,"point":[13768,20490],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13769,20490]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
