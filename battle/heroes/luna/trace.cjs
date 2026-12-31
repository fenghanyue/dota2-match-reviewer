// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['luna_eclipse','areas',{"at":519033,"views":[[519032,0,0,0],[519033,1,1,1],[522799,1,1,1],[522800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="luna_eclipse" && r.cast===409 && r.owner===10453347);
   const expected={"key":"luna_eclipse","cast":409,"actor":7,"target":7,"point":[13246,20775],"owner":10453347,"radius":675,"from":519033,"shape":1,"normal":3750,"remaining":3750};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:676}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lucent_beam','badges',{"at":114967,"views":[[114966,0,0,0],[114967,1,1,1],[115566,1,1,1],[115567,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="luna_lucent_beam" && s.kind==="modifier_stunned" && s.from===114.967);
   assert.ok(status);
   const interval={"from":114.967,"end":115.567,"target":0,"expectedEnd":115.567,"kind":"modifier_stunned","skill":"luna_lucent_beam","mask":15,"flags":1,"removed":115.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"luna_lucent_beam","rank":1,"detail":"luna-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lunar_blessing','badges',{"at":1277300,"views":[[1277299,0,0,0],[1277300,1,1,1],[1279466,1,1,1],[1279467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_luna_lunar_blessing_aura");
   const status=statuses[0].find(s=>s.skill==="luna_lunar_blessing" && s.kind==="modifier_luna_lunar_blessing_aura" && s.from===1277.3 && s.auraSerial===42120);
   assert.ok(status);
   const interval={"from":1277.3,"end":1279.467,"target":0,"expectedEnd":1277.8,"kind":"modifier_luna_lunar_blessing_aura","skill":"luna_lunar_blessing","mask":15,"flags":8,"removed":1279.467,"auraSerial":42120};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_luna_lunar_blessing_aura","skill":"luna_lunar_blessing","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lunar_blessing','innates',{"at":79000,"views":[[78999,1,0,1],[79000,1,0,1],[181666,1,0,1],[181667,1,0,1]],"slot":7},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(7,ms/1000,side).filter(r=>r.key==="luna_lunar_blessing");
   const expected={"key":"luna_lunar_blessing"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":366,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lunar_orbit','areas',{"at":999800,"views":[[999799,0,0,0],[999800,1,1,1],[1004799,1,1,1],[1004800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="luna_lunar_orbit" && r.cast===1060 && r.owner===10453347);
   const expected={"key":"luna_lunar_orbit","cast":1060,"actor":7,"target":7,"point":[12574,20837],"owner":10453347,"radius":230,"from":999800,"shape":1,"normal":5000,"remaining":5000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:231}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lunar_orbit','badges',{"at":1278933,"views":[[1278932,0,0,0],[1278933,1,1,1],[1285932,1,1,1],[1285933,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_luna_moon_glaive_shield");
   const status=statuses[3].find(s=>s.skill==="luna_lunar_orbit" && s.kind==="modifier_luna_moon_glaive_shield" && s.from===1278.933);
   assert.ok(status);
   const interval={"from":1278.933,"end":1285.933,"target":3,"expectedEnd":1285.933,"kind":"modifier_luna_moon_glaive_shield","skill":"luna_lunar_orbit","mask":15,"flags":0,"removed":1285.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_luna_moon_glaive_shield","skill":"luna_lunar_orbit","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_moon_glaive','flights',{"at":86650,"views":[[86599,0,0,0],[86600,1,0,0],[86650,1,0,0],[86699,1,0,0],[86700,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="luna_moon_glaive" && r.cast===-1 && r.handle===1073742131);
   const expected={"key":"luna_moon_glaive","actor":-1,"target":-1,"attack":false,"head":[10066,19341],"tail":[10048,19382],"cast":-1,"handle":1073742131,"from":86600,"targetHandle":13960985};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742132}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_eclipse','casts',{"at":519033,"views":[[519032,0,0,0],[519033,1,1,1],[519792,1,1,1],[519793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="luna_eclipse" && r.cast===409 && r.actor===7);
   const expected={"key":"luna_eclipse","item":false,"actor":7,"point":[13246,20775],"aim":null,"origin":[13246,20775],"at":519033,"cast":409,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13247,20775]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lucent_beam','casts',{"at":42800,"views":[[42799,0,0,0],[42800,1,1,1],[43559,1,1,1],[43560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="luna_lucent_beam" && r.cast===11 && r.actor===7);
   const expected={"key":"luna_lucent_beam","item":false,"actor":7,"point":[10282,22018],"aim":null,"origin":[10282,22018],"at":42800,"cast":11,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10283,22018]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lucent_beam','hits',{"at":114967,"views":[[114966,0,0,0],[114967,1,1,1],[115226,1,1,1],[115227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="luna_lucent_beam" && r.at===114967 && r.actor===7 && r.target===0);
   const expected={"key":"luna_lucent_beam","cast":44,"actor":7,"target":0,"point":[10568,19004],"at":114967,"phase":0,"handle":3966253,"amount":54};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10569,19004]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_lunar_orbit','casts',{"at":999800,"views":[[999799,0,0,0],[999800,1,1,1],[1000559,1,1,1],[1000560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="luna_lunar_orbit" && r.cast===1060 && r.actor===7);
   const expected={"key":"luna_lunar_orbit","item":false,"actor":7,"point":[12574,20837],"aim":null,"origin":[12574,20837],"at":999800,"cast":1060,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12575,20837]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['luna_moon_glaive','hits',{"at":91233,"views":[[91232,0,0,0],[91233,1,1,1],[91592,1,1,1],[91593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="luna_moon_glaive" && r.at===91233 && r.actor===7 && r.target===1);
   const expected={"key":"luna_moon_glaive","actor":7,"at":91233,"target":1,"point":[10212,19443],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10213,19443]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
