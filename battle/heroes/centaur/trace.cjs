// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399965':[
  ['centaur_hoof_stomp','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="centaur_hoof_stomp" && r.cast===57 && r.owner===14812645);
   const expected={"key":"centaur_hoof_stomp","actor":5,"cast":57,"owner":14812645,"point":[11646.3125,21323.125],"radius":325,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(113067);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:326}),assert.AssertionError);
   const views=[[113066,1,1,1],[113067,1,1,1],[113341,1,1,1],[113342,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['centaur_hoof_stomp','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="centaur_hoof_stomp" && s.kind==="modifier_stunned" && s.from===931.067);
   assert.ok(status);
   const interval={"from":931.067,"end":932.667,"target":0,"expectedEnd":932.667,"kind":"modifier_stunned","skill":"centaur_hoof_stomp","mask":15,"flags":1,"removed":932.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"centaur_hoof_stomp","rank":1,"benefit":false,"detail":"centaur-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(931067);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[931066,0,0,0],[931067,1,1,1],[932666,1,1,1],[932667,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
