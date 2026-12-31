// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['gnoll_assassin_envenomed_weapon','badges',{"at":597467,"views":[[597466,0,0,0],[597467,1,0,0],[599466,1,0,0],[599467,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_gnoll_assassin_envenomed_weapon_poison");
   const status=statuses[6].find(s=>s.skill==="gnoll_assassin_envenomed_weapon" && s.kind==="modifier_gnoll_assassin_envenomed_weapon_poison" && s.from===597.467);
   assert.ok(status);
   const interval={"from":597.467,"end":599.467,"target":6,"expectedEnd":599.467,"kind":"modifier_gnoll_assassin_envenomed_weapon_poison","skill":"gnoll_assassin_envenomed_weapon","mask":10,"flags":0,"removed":611.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_gnoll_assassin_envenomed_weapon_poison","skill":"gnoll_assassin_envenomed_weapon","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gnoll_assassin_envenomed_weapon','hits',{"at":1393233,"views":[[1393232,0,0,0],[1393233,1,0,0],[1393592,1,0,0],[1393593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="gnoll_assassin_envenomed_weapon" && r.at===1393233 && r.actor===-1 && r.target===7);
   const expected={"key":"gnoll_assassin_envenomed_weapon","actor":-1,"at":1393233,"target":7,"point":[24195,17211],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[24196,17211]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
