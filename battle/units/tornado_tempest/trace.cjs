// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['tornado_tempest','hits',{"at":2716667,"views":[[2716666,0,0,0],[2716667,1,0,0],[2717026,1,0,0],[2717027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tornado_tempest" && r.at===2716667 && r.actor===-1 && r.target===2);
   const expected={"key":"tornado_tempest","actor":-1,"at":2716667,"target":2,"point":[14760,12789],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14761,12789]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['tornado_tempest','badges',{"at":764900,"views":[[764899,0,0,0],[764900,1,0,0],[765399,1,0,0],[765400,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_tornado_tempest_debuff");
   const status=statuses[3].find(s=>s.skill==="tornado_tempest" && s.kind==="modifier_tornado_tempest_debuff" && s.from===764.9);
   assert.ok(status);
   const interval={"from":764.9,"end":765.4,"target":3,"expectedEnd":765.4,"kind":"modifier_tornado_tempest_debuff","skill":"tornado_tempest","mask":5,"flags":8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tornado_tempest_debuff","skill":"tornado_tempest","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
