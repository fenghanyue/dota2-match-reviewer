// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['polar_furbolg_ursa_warrior_thunder_clap','hits',{"at":699700,"views":[[699699,0,0,0],[699700,1,0,0],[700059,1,0,0],[700060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="polar_furbolg_ursa_warrior_thunder_clap" && r.at===699700 && r.actor===-1 && r.target===8);
   const expected={"key":"polar_furbolg_ursa_warrior_thunder_clap","actor":-1,"at":699700,"target":8,"point":[17554,19162],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17555,19162]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['polar_furbolg_ursa_warrior_thunder_clap','badges',{"at":228933,"views":[[228932,0,0,0],[228933,1,0,0],[231932,1,0,0],[231933,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_polar_furbolg_ursa_warrior_thunder_clap");
   const status=statuses[2].find(s=>s.skill==="polar_furbolg_ursa_warrior_thunder_clap" && s.kind==="modifier_polar_furbolg_ursa_warrior_thunder_clap" && s.from===228.933);
   assert.ok(status);
   const interval={"from":228.933,"end":231.933,"target":2,"expectedEnd":231.933,"kind":"modifier_polar_furbolg_ursa_warrior_thunder_clap","skill":"polar_furbolg_ursa_warrior_thunder_clap","mask":15,"flags":0,"removed":231.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_polar_furbolg_ursa_warrior_thunder_clap","skill":"polar_furbolg_ursa_warrior_thunder_clap","rank":5,"benefit":false};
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
