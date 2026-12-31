// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166159915':[
  ['naga_siren_ensnare','badges',{"at":2385533,"views":[[2385532,0,0,0],[2385533,1,1,1],[2390532,1,1,1],[2390533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_naga_siren_ensnare");
   const status=statuses[0].find(s=>s.skill==="naga_siren_ensnare" && s.kind==="modifier_naga_siren_ensnare" && s.from===2385.533);
   assert.ok(status);
   const interval={"from":2385.533,"end":2390.533,"target":0,"expectedEnd":2390.533,"kind":"modifier_naga_siren_ensnare","skill":"naga_siren_ensnare","mask":15,"flags":2,"removed":2390.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_naga_siren_ensnare","skill":"naga_siren_ensnare","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['naga_siren_ensnare','flights',{"at":284850,"views":[[284799,0,0,0],[284800,1,0,0],[284850,1,0,0],[284899,1,0,0],[284900,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="naga_siren_ensnare" && r.cast===151 && r.handle===1073743645);
   const expected={"key":"naga_siren_ensnare","actor":6,"target":2,"attack":false,"head":[11058.5,20858],"tail":[11024,20924],"cast":151,"handle":1073743645,"from":284800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073743646}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['naga_siren_reel_in','badges',{"at":286733,"views":[[286732,0,0,0],[286733,1,1,1],[286766,1,1,1],[286767,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_naga_siren_reel_in");
   const status=statuses[2].find(s=>s.skill==="naga_siren_reel_in" && s.kind==="modifier_naga_siren_reel_in" && s.from===286.733);
   assert.ok(status);
   const interval={"from":286.733,"end":286.767,"target":2,"expectedEnd":null,"kind":"modifier_naga_siren_reel_in","skill":"naga_siren_reel_in","mask":15,"flags":0,"removed":286.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_naga_siren_reel_in","skill":"naga_siren_reel_in","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['naga_siren_rip_tide','badges',{"at":130033,"views":[[130032,0,0,0],[130033,1,1,1],[134032,1,1,1],[134033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_naga_siren_rip_tide");
   const status=statuses[0].find(s=>s.skill==="naga_siren_rip_tide" && s.kind==="modifier_naga_siren_rip_tide" && s.from===130.033);
   assert.ok(status);
   const interval={"from":130.033,"end":134.033,"target":0,"expectedEnd":134.033,"kind":"modifier_naga_siren_rip_tide","skill":"naga_siren_rip_tide","mask":15,"flags":0,"removed":134.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_naga_siren_rip_tide","skill":"naga_siren_rip_tide","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['naga_siren_song_of_the_siren','badges',{"at":1054300,"views":[[1054299,0,0,0],[1054300,1,1,1],[1060032,1,0,1],[1060033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_naga_siren_song_of_the_siren");
   const status=statuses[0].find(s=>s.skill==="naga_siren_song_of_the_siren" && s.kind==="modifier_naga_siren_song_of_the_siren" && s.from===1054.3 && s.auraSerial===32514);
   assert.ok(status);
   const interval={"from":1054.3,"end":1060.033,"target":0,"expectedEnd":1054.7,"kind":"modifier_naga_siren_song_of_the_siren","skill":"naga_siren_song_of_the_siren","mask":15,"flags":10,"removed":1060.033,"auraSerial":32514};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_naga_siren_song_of_the_siren","skill":"naga_siren_song_of_the_siren","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['naga_siren_ensnare','casts',{"at":284800,"views":[[284799,0,0,0],[284800,1,1,1],[285559,1,1,1],[285560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="naga_siren_ensnare" && r.cast===151 && r.actor===6);
   const expected={"key":"naga_siren_ensnare","item":false,"actor":6,"point":[11024,20924],"aim":[11093,20803],"origin":[11024,20924],"at":284800,"cast":151,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11025,20924]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['naga_siren_reel_in','casts',{"at":286733,"views":[[286732,0,0,0],[286733,1,1,1],[287492,1,1,1],[287493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="naga_siren_reel_in" && r.cast===158 && r.actor===6);
   const expected={"key":"naga_siren_reel_in","item":false,"actor":6,"point":[11024,20852],"aim":null,"origin":[11024,20852],"at":286733,"cast":158,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11025,20852]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166599963':[
  ['naga_siren_reel_in','channels',{"at":230816,"views":[[230099,0,0,0],[230100,1,1,1],[230816,1,1,1],[231532,1,1,1],[231533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="naga_siren_reel_in" && r.cast===164);
   const expected={"key":"naga_siren_reel_in","actor":8,"cast":164,"dest":null,"elapsed":716,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:717}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
