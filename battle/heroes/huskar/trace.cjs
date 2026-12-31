// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['huskar_burning_spear','actions',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="huskar_burning_spear" && r.at===459667);
   const expected={"key":"huskar_burning_spear","actor":0,"point":[15812,16075],"at":459667,"type":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(459667);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:459668}),assert.AssertionError);
   const views=[[459666,0,0,0],[459667,1,1,0],[460426,1,1,0],[460427,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_burning_spear','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_huskar_burning_spear_debuff");
   const status=statuses[5].find(s=>s.skill==="huskar_burning_spear" && s.kind==="modifier_huskar_burning_spear_debuff" && s.from===37.667);
   assert.ok(status);
   const interval={"from":37.667,"end":46.667,"target":5,"expectedEnd":46.667,"kind":"modifier_huskar_burning_spear_debuff","skill":"huskar_burning_spear","mask":15,"flags":0,"removed":46.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_huskar_burning_spear_debuff","skill":"huskar_burning_spear","rank":5,"benefit":false,"detail":"spear","count":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(37667);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[37666,0,0,0],[37667,1,1,1],[46666,1,1,1],[46667,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_inner_fire','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="huskar_inner_fire" && r.cast===843 && r.owner===0);
   const expected={"key":"huskar_inner_fire","actor":0,"cast":843,"owner":0,"point":[17462.03,16957.656],"radius":500,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(1030500);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:501}),assert.AssertionError);
   const views=[[1030499,0,0,0],[1030500,1,1,1],[1030774,1,1,1],[1030775,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_inner_fire','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="huskar_inner_fire" && r.cast===843 && r.actor===5);
   const expected={"key":"huskar_inner_fire","cast":843,"origin":[17190,17058],"dest":[17087,17096],"actor":5,"ended":false,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(1030867);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[17191,17058]}),assert.AssertionError);
   const views=[[1030499,0,0,0],[1030500,1,1,1],[1030866,1,1,1],[1030867,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
