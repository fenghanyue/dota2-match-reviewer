// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['crystal_maiden_brilliance_aura','badges',{"at":71767,"views":[[71766,0,0,0],[71767,1,1,1],[336166,1,1,0],[336167,1,1,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_crystal_maiden_brilliance_aura_effect");
   const status=statuses[0].find(s=>s.skill==="crystal_maiden_brilliance_aura" && s.kind==="modifier_crystal_maiden_brilliance_aura_effect" && s.from===71.767 && s.auraSerial===2242);
   assert.ok(status);
   const interval={"from":71.767,"end":336.167,"target":0,"expectedEnd":72.267,"kind":"modifier_crystal_maiden_brilliance_aura_effect","skill":"crystal_maiden_brilliance_aura","mask":15,"flags":8,"removed":336.167,"auraSerial":2242};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_crystal_maiden_brilliance_aura_effect","skill":"crystal_maiden_brilliance_aura","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_crystal_nova','areas',{"at":537400,"views":[[537399,0,0,0],[537400,1,1,0],[537674,1,1,0],[537675,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="crystal_maiden_crystal_nova" && r.cast===580 && r.owner===0);
   const expected={"key":"crystal_maiden_crystal_nova","actor":0,"cast":580,"owner":0,"point":[21278.588,11205.4],"radius":425,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:426}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_crystal_nova','badges',{"at":1178033,"views":[[1178032,0,0,0],[1178033,1,1,1],[1182032,1,1,1],[1182033,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_crystal_maiden_crystal_nova");
   const status=statuses[5].find(s=>s.skill==="crystal_maiden_crystal_nova" && s.kind==="modifier_crystal_maiden_crystal_nova" && s.from===1178.033);
   assert.ok(status);
   const interval={"from":1178.033,"end":1182.033,"target":5,"expectedEnd":1182.033,"kind":"modifier_crystal_maiden_crystal_nova","skill":"crystal_maiden_crystal_nova","mask":15,"flags":0,"removed":1182.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_crystal_maiden_crystal_nova","skill":"crystal_maiden_crystal_nova","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_freezing_field','badges',{"at":602333,"views":[[602332,0,0,0],[602333,1,1,1],[605599,1,1,1],[605600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_crystal_maiden_freezing_field");
   const status=statuses[0].find(s=>s.skill==="crystal_maiden_freezing_field" && s.kind==="modifier_crystal_maiden_freezing_field" && s.from===602.333);
   assert.ok(status);
   const interval={"from":602.333,"end":605.6,"target":0,"expectedEnd":null,"kind":"modifier_crystal_maiden_freezing_field","skill":"crystal_maiden_freezing_field","mask":15,"flags":0,"removed":605.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_crystal_maiden_freezing_field","skill":"crystal_maiden_freezing_field","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_freezing_field','channels',{"at":603966,"views":[[602332,0,0,0],[602333,1,1,1],[603966,1,1,1],[605599,1,1,1],[605600,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="crystal_maiden_freezing_field" && r.cast===709);
   const expected={"key":"crystal_maiden_freezing_field","actor":0,"cast":709,"dest":null,"elapsed":1633,"normal":10000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1634}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_frostbite','badges',{"at":130600,"views":[[130599,0,0,0],[130600,1,1,1],[132099,1,1,1],[132100,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_crystal_maiden_frostbite");
   const status=statuses[5].find(s=>s.skill==="crystal_maiden_frostbite" && s.kind==="modifier_crystal_maiden_frostbite" && s.from===130.6);
   assert.ok(status);
   const interval={"from":130.6,"end":132.1,"target":5,"expectedEnd":132.1,"kind":"modifier_crystal_maiden_frostbite","skill":"crystal_maiden_frostbite","mask":15,"flags":2,"removed":132.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_crystal_maiden_frostbite","skill":"crystal_maiden_frostbite","rank":3,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_glacial_guard','badges',{"at":9233,"views":[[9232,0,0,0],[9233,1,1,1],[17232,1,1,1],[17233,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_crystal_maiden_crystal_nova_barrier");
   const status=statuses[0].find(s=>s.skill==="crystal_maiden_glacial_guard" && s.kind==="modifier_crystal_maiden_crystal_nova_barrier" && s.from===9.233);
   assert.ok(status);
   const interval={"from":9.233,"end":17.233,"target":0,"expectedEnd":17.233,"kind":"modifier_crystal_maiden_crystal_nova_barrier","skill":"crystal_maiden_glacial_guard","mask":15,"flags":0,"removed":17.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_crystal_maiden_crystal_nova_barrier","skill":"crystal_maiden_glacial_guard","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_glacial_guard','innates',{"at":9200,"views":[[9199,1,1,0],[9200,1,1,0],[17199,1,1,0],[17200,1,1,0]],"slot":0},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(0,ms/1000,side).filter(r=>r.key==="crystal_maiden_glacial_guard");
   const expected={"key":"crystal_maiden_glacial_guard"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":916,"at":9.2,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_crystal_nova','casts',{"at":537400,"views":[[537399,0,0,0],[537400,1,1,0],[538159,1,1,0],[538160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="crystal_maiden_crystal_nova" && r.cast===580 && r.actor===0);
   const expected={"key":"crystal_maiden_crystal_nova","item":false,"actor":0,"point":[20709,10836],"aim":null,"origin":[20709,10836],"at":537400,"cast":580,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20710,10836]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_crystal_nova','hits',{"at":596600,"views":[[596599,0,0,0],[596600,1,1,1],[596959,1,1,1],[596960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="crystal_maiden_crystal_nova" && r.at===596600 && r.actor===0 && r.target===9);
   const expected={"key":"crystal_maiden_crystal_nova","actor":0,"at":596600,"target":9,"point":[14552,15067],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14553,15067]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_freezing_field','casts',{"at":602333,"views":[[602332,0,0,0],[602333,1,1,1],[603092,1,1,1],[603093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="crystal_maiden_freezing_field" && r.cast===709 && r.actor===0);
   const expected={"key":"crystal_maiden_freezing_field","item":false,"actor":0,"point":[15268,15264],"aim":null,"origin":[15268,15264],"at":602333,"cast":709,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15269,15264]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['crystal_maiden_freezing_field','hits',{"at":602533,"views":[[602532,0,0,0],[602533,1,0,1],[602892,1,0,1],[602893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="crystal_maiden_freezing_field" && r.at===602533 && r.actor===0 && r.target===9);
   const expected={"key":"crystal_maiden_freezing_field","actor":0,"at":602533,"target":9,"point":[14811,15840],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14812,15840]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
