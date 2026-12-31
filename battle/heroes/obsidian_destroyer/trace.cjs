// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['obsidian_destroyer_astral_imprisonment','badges',{"at":1194800,"views":[[1194799,0,0,0],[1194800,1,1,0],[1198799,1,1,0],[1198800,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_obsidian_destroyer_astral_imprisonment_prison");
   const status=statuses[3].find(s=>s.skill==="obsidian_destroyer_astral_imprisonment" && s.kind==="modifier_obsidian_destroyer_astral_imprisonment_prison" && s.from===1194.8);
   assert.ok(status);
   const interval={"from":1194.8,"end":1198.8,"target":3,"expectedEnd":1198.8,"kind":"modifier_obsidian_destroyer_astral_imprisonment_prison","skill":"obsidian_destroyer_astral_imprisonment","mask":15,"flags":0,"removed":1198.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_obsidian_destroyer_astral_imprisonment_prison","skill":"obsidian_destroyer_astral_imprisonment","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['obsidian_destroyer_objurgation','badges',{"at":885367,"views":[[885366,0,0,0],[885367,1,1,0],[895366,1,1,0],[895367,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_obsidian_destroyer_equilibrium_barrier");
   const status=statuses[4].find(s=>s.skill==="obsidian_destroyer_objurgation" && s.kind==="modifier_obsidian_destroyer_equilibrium_barrier" && s.from===885.367);
   assert.ok(status);
   const interval={"from":885.367,"end":895.367,"target":4,"expectedEnd":895.367,"kind":"modifier_obsidian_destroyer_equilibrium_barrier","skill":"obsidian_destroyer_objurgation","mask":5,"flags":0,"removed":895.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_obsidian_destroyer_equilibrium_barrier","skill":"obsidian_destroyer_objurgation","rank":5,"benefit":null};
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
