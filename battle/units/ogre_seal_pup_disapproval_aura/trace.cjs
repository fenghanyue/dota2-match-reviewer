// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['ogre_seal_pup_disapproval_aura','badges',{"at":1622500,"views":[[1622499,0,0,0],[1622500,1,0,0],[1623866,1,0,0],[1623867,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_ogre_seal_pup_disapproval");
   const status=statuses[1].find(s=>s.skill==="ogre_seal_pup_disapproval_aura" && s.kind==="modifier_ogre_seal_pup_disapproval" && s.from===1622.5 && s.auraSerial===96529);
   assert.ok(status);
   const interval={"from":1622.5,"end":1623.867,"target":1,"expectedEnd":1623,"kind":"modifier_ogre_seal_pup_disapproval","skill":"ogre_seal_pup_disapproval_aura","mask":5,"flags":8,"removed":1623.867,"auraSerial":96529};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_seal_pup_disapproval","skill":"ogre_seal_pup_disapproval_aura","rank":5,"benefit":null};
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
