// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166159915':[
  ['vengefulspirit_command_aura','badges',{"at":389367,"views":[[389366,0,0,0],[389367,1,1,1],[390132,0,0,0],[390133,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_vengefulspirit_command_aura_effect");
   const status=statuses[5].find(s=>s.skill==="vengefulspirit_command_aura" && s.kind==="modifier_vengefulspirit_command_aura_effect" && s.from===389.367 && s.auraSerial===11575);
   assert.ok(status);
   const interval={"from":389.367,"end":390.133,"target":5,"expectedEnd":389.867,"kind":"modifier_vengefulspirit_command_aura_effect","skill":"vengefulspirit_command_aura","mask":15,"flags":8,"removed":390.133,"auraSerial":11575};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_vengefulspirit_command_aura_effect","skill":"vengefulspirit_command_aura","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_magic_missile','badges',{"at":4767,"views":[[4766,0,0,0],[4767,1,1,1],[5966,1,1,1],[5967,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="vengefulspirit_magic_missile" && s.kind==="modifier_stunned" && s.from===4.767);
   assert.ok(status);
   const interval={"from":4.767,"end":5.967,"target":0,"expectedEnd":5.967,"kind":"modifier_stunned","skill":"vengefulspirit_magic_missile","mask":15,"flags":1,"removed":5.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"vengefulspirit_magic_missile","rank":1,"detail":"venge-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_magic_missile','flights',{"at":4666,"views":[[4532,0,0,0],[4533,1,0,0],[4666,1,0,1],[4799,1,0,1],[4800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="vengefulspirit_magic_missile" && r.cast===0 && r.handle===1073741836);
   const expected={"key":"vengefulspirit_magic_missile","actor":8,"target":0,"attack":false,"head":[15825.328358208955,17574.79104477612],"tail":[16002,17547],"cast":0,"handle":1073741836,"from":4533,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741837}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_nether_swap','moves',{"at":606700,"views":[[606699,0,0,0],[606700,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="vengefulspirit_nether_swap" && r.cast===391 && r.actor===8);
   const expected={"key":"vengefulspirit_nether_swap","actor":8,"cast":391,"origin":[15525,16534],"dest":[14612,16797],"from":606700,"ended":true,"ally":false,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15526,16534]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_retribution','badges',{"at":926967,"views":[[926966,0,0,0],[926967,1,1,1],[1053799,1,1,1],[1053800,1,1,1]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_vengefulspirit_retribution_tracker");
   const status=statuses[0].find(s=>s.skill==="vengefulspirit_retribution" && s.kind==="modifier_vengefulspirit_retribution_tracker" && s.from===926.967);
   assert.ok(status);
   const interval={"from":926.967,"end":1053.8,"target":0,"expectedEnd":null,"kind":"modifier_vengefulspirit_retribution_tracker","skill":"vengefulspirit_retribution","mask":15,"flags":0,"removed":1053.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_vengefulspirit_retribution_tracker","skill":"vengefulspirit_retribution","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_wave_of_terror','flights',{"at":325666,"views":[[325332,0,0,0],[325333,1,0,1],[325666,1,0,1],[325999,1,0,1],[326000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="vengefulspirit_wave_of_terror" && r.cast===183 && r.handle===2113);
   const expected={"key":"vengefulspirit_wave_of_terror","actor":8,"target":-1,"attack":false,"head":[10603.0269094,21693.91653032],"tail":[11045.5696774,21879.80876072],"cast":183,"handle":2113,"from":325333,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:2114}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_magic_missile','casts',{"at":4567,"views":[[4566,0,0,0],[4567,1,1,1],[5326,1,1,1],[5327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="vengefulspirit_magic_missile" && r.cast===0 && r.actor===8);
   const expected={"key":"vengefulspirit_magic_missile","item":false,"actor":8,"point":[16002,17547],"aim":[15609,17606],"origin":[16002,17547],"at":4567,"cast":0,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16003,17547]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_magic_missile','hits',{"at":4767,"views":[[4766,0,0,0],[4767,1,1,1],[5126,1,1,1],[5127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="vengefulspirit_magic_missile" && r.at===4767 && r.actor===8 && r.target===0);
   const expected={"key":"vengefulspirit_magic_missile","actor":8,"at":4767,"target":0,"point":[15667,17605],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15668,17605]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_nether_swap','casts',{"at":606700,"views":[[606699,0,0,0],[606700,1,1,1],[607459,1,1,1],[607460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="vengefulspirit_nether_swap" && r.cast===391 && r.actor===8);
   const expected={"key":"vengefulspirit_nether_swap","item":false,"actor":8,"point":[14612,16797],"aim":null,"origin":[14612,16797],"at":606700,"cast":391,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14613,16797]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_nether_swap','hits',{"at":606700,"views":[[606699,0,0,0],[606700,1,1,1],[607059,1,1,1],[607060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="vengefulspirit_nether_swap" && r.at===606700 && r.actor===8 && r.target===1);
   const expected={"key":"vengefulspirit_nether_swap","actor":8,"at":606700,"target":1,"point":[15525,16534],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15526,16534]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_wave_of_terror','casts',{"at":325333,"views":[[325332,0,0,0],[325333,1,0,1],[326092,1,0,1],[326093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="vengefulspirit_wave_of_terror" && r.cast===183 && r.actor===8);
   const expected={"key":"vengefulspirit_wave_of_terror","item":false,"actor":8,"point":[11217,21952],"aim":null,"origin":[11217,21952],"at":325333,"cast":183,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11218,21952]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['vengefulspirit_wave_of_terror','hits',{"at":325567,"views":[[325566,0,0,0],[325567,1,1,1],[325926,1,1,1],[325927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="vengefulspirit_wave_of_terror" && r.at===325567 && r.actor===8 && r.target===0);
   const expected={"key":"vengefulspirit_wave_of_terror","actor":8,"at":325567,"target":0,"point":[10437,21703],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10438,21703]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
