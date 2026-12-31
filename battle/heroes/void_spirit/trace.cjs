// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['void_spirit_aether_remnant','areas',{"at":118933,"views":[[118932,0,0,0],[118933,1,1,1],[120399,1,1,1],[120400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="void_spirit_aether_remnant" && r.cast===64 && r.owner===15207187);
   const expected={"key":"void_spirit_aether_remnant","actor":9,"cast":64,"owner":15207187,"point":[16073.875,16006.75],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_aether_remnant","axis":null,"phase":0,"normal":17000,"from":118933};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_aether_remnant','badges',{"at":119400,"views":[[119399,0,0,0],[119400,1,1,1],[120399,1,1,1],[120400,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_void_spirit_aether_remnant_pull");
   const status=statuses[0].find(s=>s.skill==="void_spirit_aether_remnant" && s.kind==="modifier_void_spirit_aether_remnant_pull" && s.from===119.4);
   assert.ok(status);
   const interval={"from":119.4,"end":120.4,"target":0,"expectedEnd":120.4,"kind":"modifier_void_spirit_aether_remnant_pull","skill":"void_spirit_aether_remnant","mask":15,"flags":4,"removed":120.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_void_spirit_aether_remnant_pull","skill":"void_spirit_aether_remnant","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_aether_remnant','flights',{"at":118866,"views":[[118799,0,0,0],[118800,1,0,0],[118866,1,0,0],[118932,1,0,0],[118933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="void_spirit_aether_remnant" && r.cast===64 && r.handle===636);
   const expected={"key":"void_spirit_aether_remnant","actor":9,"target":-1,"attack":false,"head":[16184.49193916,16035.176999899999],"tail":[16242.023,16049.96],"cast":64,"handle":636,"from":118800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:637}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_astral_step','badges',{"at":517267,"views":[[517266,0,0,0],[517267,1,1,1],[518532,1,1,1],[518533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_void_spirit_astral_step_debuff");
   const status=statuses[0].find(s=>s.skill==="void_spirit_astral_step" && s.kind==="modifier_void_spirit_astral_step_debuff" && s.from===517.267);
   assert.ok(status);
   const interval={"from":517.267,"end":518.533,"target":0,"expectedEnd":518.517,"kind":"modifier_void_spirit_astral_step_debuff","skill":"void_spirit_astral_step","mask":15,"flags":0,"removed":518.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_void_spirit_astral_step_debuff","skill":"void_spirit_astral_step","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_resonant_pulse','badges',{"at":1841333,"views":[[1841332,0,0,0],[1841333,1,1,1],[1842832,1,1,1],[1842833,1,1,1]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_silence");
   const status=statuses[1].find(s=>s.skill==="void_spirit_resonant_pulse" && s.kind==="modifier_silence" && s.from===1841.333);
   assert.ok(status);
   const interval={"from":1841.333,"end":1842.833,"target":1,"expectedEnd":1843.083,"kind":"modifier_silence","skill":"void_spirit_resonant_pulse","mask":15,"flags":4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_silence","skill":"void_spirit_resonant_pulse","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_resonant_pulse','flights',{"at":59966,"views":[[59799,0,0,0],[59800,1,0,0],[59966,1,0,0],[60132,1,0,0],[60133,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="void_spirit_resonant_pulse" && r.cast===-1 && r.handle===1073742049);
   const expected={"key":"void_spirit_resonant_pulse","actor":0,"target":9,"attack":false,"head":[15888.7,16088.99],"tail":[15739,16080],"cast":-1,"handle":1073742049,"from":59800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742050}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_aether_remnant','casts',{"at":118767,"views":[[118766,0,0,0],[118767,1,1,1],[119526,1,1,1],[119527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="void_spirit_aether_remnant" && r.cast===64 && r.actor===9);
   const expected={"key":"void_spirit_aether_remnant","item":false,"actor":9,"point":[16242,16050],"aim":null,"origin":[16242,16050],"at":118767,"cast":64,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16243,16050]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_aether_remnant','hits',{"at":119400,"views":[[119399,0,0,0],[119400,1,1,1],[119759,1,1,1],[119760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="void_spirit_aether_remnant" && r.at===119400 && r.actor===9 && r.target===0);
   const expected={"key":"void_spirit_aether_remnant","actor":9,"at":119400,"target":0,"point":[15789,15871],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15790,15871]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_resonant_pulse','casts',{"at":12300,"views":[[12299,0,0,0],[12300,1,1,1],[13059,1,1,1],[13060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="void_spirit_resonant_pulse" && r.cast===11 && r.actor===9);
   const expected={"key":"void_spirit_resonant_pulse","item":false,"actor":9,"point":[16896,15649],"aim":null,"origin":[16896,15649],"at":12300,"cast":11,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16897,15649]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['void_spirit_resonant_pulse','hits',{"at":59800,"views":[[59799,0,0,0],[59800,1,1,1],[60159,1,1,1],[60160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="void_spirit_resonant_pulse" && r.at===59800 && r.actor===9 && r.target===0);
   const expected={"key":"void_spirit_resonant_pulse","actor":9,"at":59800,"target":0,"point":[15739,16080],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15740,16080]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
