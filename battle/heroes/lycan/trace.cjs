// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['lycan_feral_impulse','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_lycan_feral_impulse");
   const status=statuses[3].find(s=>s.skill==="lycan_feral_impulse" && s.kind==="modifier_lycan_feral_impulse" && s.from===79.667 && s.auraSerial===7377);
   assert.ok(status);
   const interval={"from":79.667,"end":175,"target":3,"expectedEnd":80.167,"kind":"modifier_lycan_feral_impulse","skill":"lycan_feral_impulse","mask":15,"flags":8,"removed":175,"auraSerial":7377};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lycan_feral_impulse","skill":"lycan_feral_impulse","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(79667);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[79666,0,0,0],[79667,1,1,1],[174999,1,1,1],[175000,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lycan_summon_wolves','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lycan_summon_wolves" && r.cast===5 && r.owner===16058114);
   const expected={"key":"lycan_summon_wolves","unit":true,"unitKey":"npc_dota_lycan_wolf1","owner":16058114,"radius":0,"point":[9909.25,20393.406],"actor":3,"cast":5,"from":37200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(37200);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[37199,0,0,0],[37200,1,1,0],[84399,1,1,0],[84400,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
