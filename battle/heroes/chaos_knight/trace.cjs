// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['chaos_knight_armageddon','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="chaos_knight_armageddon");
   const expected={"key":"chaos_knight_armageddon"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(413933);
   assert.ok(innate);
   verify(innate);
   const first={"serial":11798,"at":413.933,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[413932,0,0,0],[413933,1,1,0],[416732,1,1,0],[416733,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_chaos_bolt','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="chaos_knight_chaos_bolt" && s.kind==="modifier_stunned" && s.from===1062.9);
   assert.ok(status);
   const interval={"from":1062.9,"end":1064.267,"target":5,"expectedEnd":1065.5936517,"kind":"modifier_stunned","skill":"chaos_knight_chaos_bolt","mask":15,"flags":0,"removed":1064.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"chaos_knight_chaos_bolt","rank":1,"benefit":false,"detail":"chaos-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1062900);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1062899,0,0,0],[1062900,1,1,0],[1064266,1,1,0],[1064267,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_chaos_bolt','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="chaos_knight_chaos_bolt" && r.cast===8 && r.handle===1073741854);
   const expected={"key":"chaos_knight_chaos_bolt","actor":1,"target":9,"attack":false,"head":[11322.78947368421,20706.3007518797],"tail":[11162.164179104477,20731.074626865673],"cast":8,"handle":1073741854,"from":31800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(32183);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741855}),assert.AssertionError);
   const views=[[31799,0,0,0],[31800,1,1,0],[32183,1,1,0],[32566,1,1,0],[32567,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
