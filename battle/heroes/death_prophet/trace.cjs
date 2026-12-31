// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['death_prophet_exorcism','badges',{"at":476267,"views":[[476266,0,0,0],[476267,1,1,1],[520766,1,1,0],[520767,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_death_prophet_exorcism");
   const status=statuses[3].find(s=>s.skill==="death_prophet_exorcism" && s.kind==="modifier_death_prophet_exorcism" && s.from===476.267);
   assert.ok(status);
   const interval={"from":476.267,"end":520.767,"target":3,"expectedEnd":null,"kind":"modifier_death_prophet_exorcism","skill":"death_prophet_exorcism","mask":15,"flags":0,"removed":520.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_death_prophet_exorcism","skill":"death_prophet_exorcism","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['death_prophet_silence','areas',{"at":617733,"views":[[617732,0,0,0],[617733,1,1,0],[618007,1,1,0],[618008,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="death_prophet_silence" && r.cast===386 && r.owner===0);
   const expected={"key":"death_prophet_silence","actor":3,"cast":386,"owner":0,"point":[17315.266,17208.373],"radius":450,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:451}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['death_prophet_silence','badges',{"at":1281267,"views":[[1281266,0,0,0],[1281267,1,1,0],[1286266,1,1,0],[1286267,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_death_prophet_silence");
   const status=statuses[5].find(s=>s.skill==="death_prophet_silence" && s.kind==="modifier_death_prophet_silence" && s.from===1281.267);
   assert.ok(status);
   const interval={"from":1281.267,"end":1286.267,"target":5,"expectedEnd":1286.267,"kind":"modifier_death_prophet_silence","skill":"death_prophet_silence","mask":15,"flags":4,"removed":1286.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_death_prophet_silence","skill":"death_prophet_silence","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['death_prophet_spirit_siphon','badges',{"at":130833,"views":[[130832,0,0,0],[130833,1,1,1],[133099,1,1,1],[133100,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_death_prophet_spirit_siphon");
   const status=statuses[3].find(s=>s.skill==="death_prophet_spirit_siphon" && s.kind==="modifier_death_prophet_spirit_siphon" && s.from===130.833);
   assert.ok(status);
   const interval={"from":130.833,"end":133.1,"target":3,"expectedEnd":136.833,"kind":"modifier_death_prophet_spirit_siphon","skill":"death_prophet_spirit_siphon","mask":15,"flags":0,"removed":133.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_death_prophet_spirit_siphon","skill":"death_prophet_spirit_siphon","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['death_prophet_witchcraft','innates',{"at":22667,"views":[[22666,1,1,0],[22667,1,1,0],[24466,1,1,0],[24467,1,1,0]],"slot":3},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(3,ms/1000,side).filter(r=>r.key==="death_prophet_witchcraft");
   const expected={"key":"death_prophet_witchcraft"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":3890,"at":22.667,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['death_prophet_silence','casts',{"at":617500,"views":[[617499,0,0,0],[617500,1,1,1],[618259,1,1,1],[618260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="death_prophet_silence" && r.cast===386 && r.actor===3);
   const expected={"key":"death_prophet_silence","item":false,"actor":3,"point":[17108,16732],"aim":null,"origin":[17108,16732],"at":617500,"cast":386,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17109,16732]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
