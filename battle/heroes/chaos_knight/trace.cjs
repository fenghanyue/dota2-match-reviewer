// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['chaos_knight_armageddon','innates',{"at":413933,"views":[[413932,0,0,0],[413933,1,1,0],[416732,1,1,0],[416733,1,1,0]],"slot":1},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="chaos_knight_armageddon");
   const expected={"key":"chaos_knight_armageddon"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":11798,"at":413.933,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_chaos_bolt','badges',{"at":1062900,"views":[[1062899,0,0,0],[1062900,1,1,0],[1064266,1,1,0],[1064267,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="chaos_knight_chaos_bolt" && s.kind==="modifier_stunned" && s.from===1062.9);
   assert.ok(status);
   const interval={"from":1062.9,"end":1064.267,"target":5,"expectedEnd":1065.5936517,"kind":"modifier_stunned","skill":"chaos_knight_chaos_bolt","mask":15,"flags":0,"removed":1064.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"chaos_knight_chaos_bolt","rank":1,"benefit":false,"detail":"chaos-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_chaos_bolt','flights',{"at":32183,"views":[[31799,0,0,0],[31800,1,1,0],[32183,1,1,0],[32566,1,1,0],[32567,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="chaos_knight_chaos_bolt" && r.cast===8 && r.handle===1073741854);
   const expected={"key":"chaos_knight_chaos_bolt","actor":1,"target":9,"attack":false,"head":[11322.78947368421,20706.3007518797],"tail":[11162.164179104477,20731.074626865673],"cast":8,"handle":1073741854,"from":31800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741855}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_armageddon','casts',{"at":412933,"views":[[412932,0,0,0],[412933,1,1,0],[413692,1,1,0],[413693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chaos_knight_armageddon" && r.cast===387 && r.actor===1);
   const expected={"key":"chaos_knight_armageddon","item":false,"actor":1,"point":[10489,19550],"aim":null,"origin":[10489,19550],"at":412933,"cast":387,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10490,19550]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_armageddon','hits',{"at":854500,"views":[[854499,0,0,0],[854500,1,1,0],[854859,1,1,0],[854860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="chaos_knight_armageddon" && r.at===854500 && r.actor===1 && r.target===9);
   const expected={"key":"chaos_knight_armageddon","actor":1,"at":854500,"target":9,"point":[9243,17228],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9244,17228]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_chaos_bolt','casts',{"at":31767,"views":[[31766,0,0,0],[31767,1,1,1],[32526,1,1,1],[32527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chaos_knight_chaos_bolt" && r.cast===8 && r.actor===1);
   const expected={"key":"chaos_knight_chaos_bolt","item":false,"actor":1,"point":[10982,20761],"aim":[11693,20634],"origin":[10982,20761],"at":31767,"cast":8,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10983,20761]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_chaos_bolt','hits',{"at":32567,"views":[[32566,0,0,0],[32567,1,1,1],[32926,1,1,1],[32927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="chaos_knight_chaos_bolt" && r.at===32567 && r.actor===1 && r.target===9);
   const expected={"key":"chaos_knight_chaos_bolt","actor":1,"at":32567,"target":9,"point":[11874,20631],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11875,20631]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_phantasm','casts',{"at":400767,"views":[[400766,0,0,0],[400767,1,0,0],[401526,1,1,0],[401527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chaos_knight_phantasm" && r.cast===368 && r.actor===1);
   const expected={"key":"chaos_knight_phantasm","item":false,"actor":1,"point":[10836,18488],"aim":null,"origin":[10836,18488],"at":400767,"cast":368,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10837,18488]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chaos_knight_reality_rift','casts',{"at":75833,"views":[[75832,0,0,0],[75833,1,1,1],[76592,1,1,1],[76593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chaos_knight_reality_rift" && r.cast===34 && r.actor===1);
   const expected={"key":"chaos_knight_reality_rift","item":false,"actor":1,"point":[10940,21201],"aim":null,"origin":[10940,21201],"at":75833,"cast":34,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10941,21201]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
