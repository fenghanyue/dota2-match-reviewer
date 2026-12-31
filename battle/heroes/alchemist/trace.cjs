// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189874':[
  ['alchemist_acid_spray','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="alchemist_acid_spray" && r.cast===11 && r.owner===12846847);
   const expected={"key":"alchemist_acid_spray","actor":4,"cast":11,"owner":12846847,"point":[10662.875,21982.344],"radius":350,"from":42067,"remaining":15000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(42067);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   const views=[[42066,0,0,0],[42067,1,1,1],[57066,1,1,0],[57067,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['alchemist_corrosive_weaponry','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_alchemist_corrosive_weaponry_debuff");
   const status=statuses[5].find(s=>s.skill==="alchemist_corrosive_weaponry" && s.kind==="modifier_alchemist_corrosive_weaponry_debuff" && s.from===2197.267);
   assert.ok(status);
   const interval={"from":2197.267,"end":2201.267,"target":5,"expectedEnd":2201.267,"kind":"modifier_alchemist_corrosive_weaponry_debuff","skill":"alchemist_corrosive_weaponry","mask":15,"flags":0,"removed":2201.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_alchemist_corrosive_weaponry_debuff","skill":"alchemist_corrosive_weaponry","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2197267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2197266,0,0,0],[2197267,1,1,1],[2201266,1,0,1],[2201267,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['alchemist_goblins_greed','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(4,ms/1000,side).filter(r=>r.key==="alchemist_goblins_greed");
   const expected={"key":"alchemist_goblins_greed"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(105400);
   assert.ok(innate);
   verify(innate);
   const first={"serial":331,"at":105.4,"count":4};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[105399,1,1,0],[105400,1,1,0],[106666,1,1,0],[106667,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['alchemist_unstable_concoction_throw','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[4].find(s=>s.skill==="alchemist_unstable_concoction_throw" && s.kind==="modifier_stunned" && s.from===504.533);
   assert.ok(status);
   const interval={"from":504.533,"end":506.3,"target":4,"expectedEnd":506.283,"kind":"modifier_stunned","skill":"alchemist_unstable_concoction_throw","mask":15,"flags":1,"removed":506.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"alchemist_unstable_concoction_throw","rank":1,"detail":"alchemist-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(504533);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[504532,0,0,0],[504533,1,1,1],[506299,1,1,1],[506300,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['alchemist_unstable_concoction_throw','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="alchemist_unstable_concoction_throw" && r.cast===96 && r.handle===1073742738);
   const expected={"key":"alchemist_unstable_concoction_throw","actor":4,"target":9,"attack":false,"head":[9978.014925373134,21545.776119402984],"tail":[9995.962406015038,21385.38345864662],"cast":96,"handle":1073742738,"from":168000,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(168283);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742739}),assert.AssertionError);
   const views=[[167999,0,0,0],[168000,1,1,0],[168283,1,1,0],[168566,1,1,0],[168567,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
