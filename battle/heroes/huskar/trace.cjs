// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['huskar_burning_spear','actions',{"at":459667,"views":[[459666,0,0,0],[459667,1,1,0],[460426,1,1,0],[460427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="huskar_burning_spear" && r.at===459667);
   const expected={"key":"huskar_burning_spear","actor":0,"point":[15812,16075],"at":459667,"type":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:459668}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_burning_spear','badges',{"at":37667,"views":[[37666,0,0,0],[37667,1,1,1],[46666,1,1,1],[46667,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_huskar_burning_spear_debuff");
   const status=statuses[5].find(s=>s.skill==="huskar_burning_spear" && s.kind==="modifier_huskar_burning_spear_debuff" && s.from===37.667);
   assert.ok(status);
   const interval={"from":37.667,"end":46.667,"target":5,"expectedEnd":46.667,"kind":"modifier_huskar_burning_spear_debuff","skill":"huskar_burning_spear","mask":15,"flags":0,"removed":46.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_huskar_burning_spear_debuff","skill":"huskar_burning_spear","rank":5,"benefit":false,"detail":"spear","count":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_inner_fire','areas',{"at":1030500,"views":[[1030499,0,0,0],[1030500,1,1,1],[1030774,1,1,1],[1030775,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="huskar_inner_fire" && r.cast===843 && r.owner===0);
   const expected={"key":"huskar_inner_fire","actor":0,"cast":843,"owner":0,"point":[17462.03,16957.656],"radius":500,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:501}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_inner_fire','moves',{"at":1030867,"views":[[1030499,0,0,0],[1030500,1,1,1],[1030866,1,1,1],[1030867,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="huskar_inner_fire" && r.cast===843 && r.actor===5);
   const expected={"key":"huskar_inner_fire","cast":843,"origin":[17190,17058],"dest":[17087,17096],"actor":5,"ended":false,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[17191,17058]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_inner_fire','casts',{"at":1030500,"views":[[1030499,0,0,0],[1030500,1,1,1],[1031259,1,1,1],[1031260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="huskar_inner_fire" && r.cast===843 && r.actor===0);
   const expected={"key":"huskar_inner_fire","item":false,"actor":0,"point":[17462,16958],"aim":null,"origin":[17462,16958],"at":1030500,"cast":843,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17463,16958]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_inner_fire','hits',{"at":1030500,"views":[[1030499,0,0,0],[1030500,1,1,1],[1030859,1,1,1],[1030860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="huskar_inner_fire" && r.at===1030500 && r.actor===0 && r.target===5);
   const expected={"key":"huskar_inner_fire","actor":0,"at":1030500,"target":5,"point":[17190,17058],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17191,17058]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['huskar_life_break','hits',{"at":634567,"views":[[634566,0,0,0],[634567,1,1,1],[634926,1,1,1],[634927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="huskar_life_break" && r.at===634567 && r.actor===0 && r.target===8);
   const expected={"key":"huskar_life_break","actor":0,"at":634567,"target":8,"point":[22685,13419],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22686,13419]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
