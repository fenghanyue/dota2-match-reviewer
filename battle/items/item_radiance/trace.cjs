// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_radiance','hits',{"at":1149533,"views":[[1149532,0,0,0],[1149533,1,1,1],[1149892,1,1,1],[1149893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_radiance" && r.at===1149533 && r.actor===0 && r.target===7);
   const expected={"key":"item_radiance","actor":0,"at":1149533,"target":7,"point":[18972,15356],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18973,15356]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165679734':[
  ['item_radiance','casts',{"at":1531033,"views":[[1531032,0,0,0],[1531033,1,1,0],[1532482,1,1,0],[1532483,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_radiance" && r.cast===1848 && r.actor===4);
   const expected={"key":"item_radiance","item":true,"actor":4,"point":[10959,19983],"aim":null,"origin":[10959,19983],"at":1531033,"cast":1848,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10960,19983]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['item_radiance','badges',{"at":1915167,"views":[[1915166,0,0,0],[1915167,1,1,1],[1921066,0,0,0],[1921067,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_radiance_debuff");
   const status=statuses[0].find(s=>s.skill==="item_radiance" && s.kind==="modifier_item_radiance_debuff" && s.from===1915.167 && s.auraSerial===77636);
   assert.ok(status);
   const interval={"from":1915.167,"end":1921.067,"target":0,"expectedEnd":1915.667,"kind":"modifier_item_radiance_debuff","skill":"item_radiance","mask":15,"flags":8,"removed":1921.067,"auraSerial":77636};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_radiance_debuff","skill":"item_radiance","rank":5,"benefit":null};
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
