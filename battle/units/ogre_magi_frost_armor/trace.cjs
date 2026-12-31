// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522313':[
  ['ogre_magi_frost_armor','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_ogre_magi_frost_armor");
   const status=statuses[8].find(s=>s.skill==="ogre_magi_frost_armor" && s.kind==="modifier_ogre_magi_frost_armor" && s.from===1010.167);
   assert.ok(status);
   const interval={"from":1010.167,"end":1055.167,"target":8,"expectedEnd":1055.167,"kind":"modifier_ogre_magi_frost_armor","skill":"ogre_magi_frost_armor","mask":10,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_magi_frost_armor","skill":"ogre_magi_frost_armor","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1010167);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1010166,0,0,0],[1010167,1,0,0],[1055166,1,0,0],[1055167,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
