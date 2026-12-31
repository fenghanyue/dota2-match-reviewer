// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522313':[
  ['ogre_magi_frost_armor','badges',{"at":1010167,"views":[[1010166,0,0,0],[1010167,1,0,0],[1055166,1,0,0],[1055167,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_ogre_magi_frost_armor");
   const status=statuses[8].find(s=>s.skill==="ogre_magi_frost_armor" && s.kind==="modifier_ogre_magi_frost_armor" && s.from===1010.167);
   assert.ok(status);
   const interval={"from":1010.167,"end":1055.167,"target":8,"expectedEnd":1055.167,"kind":"modifier_ogre_magi_frost_armor","skill":"ogre_magi_frost_armor","mask":10,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_magi_frost_armor","skill":"ogre_magi_frost_armor","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_frost_armor','casts',{"at":1010167,"views":[[1010166,0,0,0],[1010167,1,0,0],[1010926,1,0,0],[1010927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ogre_magi_frost_armor" && r.cast===1379 && r.actor===-1);
   const expected={"key":"ogre_magi_frost_armor","item":false,"actor":-1,"point":[16610,14721],"aim":[16600,14619],"origin":[16610,14721],"at":1010167,"cast":1379,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16611,14721]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
