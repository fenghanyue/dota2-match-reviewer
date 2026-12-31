// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['grimstroke_dark_artistry','badges',{"at":1318267,"views":[[1318266,0,0,0],[1318267,1,1,1],[1320032,1,1,1],[1320033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_dark_artistry_slow");
   const status=statuses[0].find(s=>s.skill==="grimstroke_dark_artistry" && s.kind==="modifier_grimstroke_dark_artistry_slow" && s.from===1318.267);
   assert.ok(status);
   const interval={"from":1318.267,"end":1320.033,"target":0,"expectedEnd":1320.017,"kind":"modifier_grimstroke_dark_artistry_slow","skill":"grimstroke_dark_artistry","mask":15,"flags":0,"removed":1320.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_dark_artistry_slow","skill":"grimstroke_dark_artistry","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','areas',{"at":144800,"views":[[144799,0,0,0],[144800,1,1,1],[148332,1,1,1],[148333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="grimstroke_ink_creature" && r.cast===77 && r.owner===3492067);
   const expected={"key":"grimstroke_ink_creature","actor":7,"cast":77,"owner":3492067,"point":[23127.688,12133.5625],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":0,"from":144800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','badges',{"at":790500,"views":[[790499,0,0,0],[790500,1,1,1],[795499,1,1,1],[795500,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_ink_creature_debuff");
   const status=statuses[0].find(s=>s.skill==="grimstroke_ink_creature" && s.kind==="modifier_grimstroke_ink_creature_debuff" && s.from===790.5);
   assert.ok(status);
   const interval={"from":790.5,"end":795.5,"target":0,"expectedEnd":795.5,"kind":"modifier_grimstroke_ink_creature_debuff","skill":"grimstroke_ink_creature","mask":15,"flags":4,"removed":795.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_ink_creature_debuff","skill":"grimstroke_ink_creature","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','flights',{"at":288033,"views":[[287799,0,0,0],[287800,1,0,0],[288033,1,0,0],[288266,1,0,0],[288267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="grimstroke_ink_creature" && r.cast===161 && r.handle===1073743921);
   const expected={"key":"grimstroke_ink_creature","actor":-1,"target":7,"attack":false,"head":[21036.925373134327,10829.611940298508],"tail":[21190.571428571428,10690.646616541353],"cast":161,"handle":1073743921,"from":287800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073743922}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_trail','badges',{"at":790500,"views":[[790499,0,0,0],[790500,1,1,1],[794499,1,1,1],[794500,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_ink_trail_debuff");
   const status=statuses[0].find(s=>s.skill==="grimstroke_ink_trail" && s.kind==="modifier_grimstroke_ink_trail_debuff" && s.from===790.5);
   assert.ok(status);
   const interval={"from":790.5,"end":794.5,"target":0,"expectedEnd":794.5,"kind":"modifier_grimstroke_ink_trail_debuff","skill":"grimstroke_ink_trail","mask":15,"flags":0,"removed":802.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_ink_trail_debuff","skill":"grimstroke_ink_trail","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_soul_chain','badges',{"at":894267,"views":[[894266,0,0,0],[894267,1,1,1],[900266,1,1,1],[900267,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_soul_chain");
   const status=statuses[0].find(s=>s.skill==="grimstroke_soul_chain" && s.kind==="modifier_grimstroke_soul_chain" && s.from===894.267);
   assert.ok(status);
   const interval={"from":894.267,"end":900.267,"target":0,"expectedEnd":null,"kind":"modifier_grimstroke_soul_chain","skill":"grimstroke_soul_chain","mask":15,"flags":0,"removed":900.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_soul_chain","skill":"grimstroke_soul_chain","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_spirit_walk','badges',{"at":793633,"views":[[793632,0,0,0],[793633,1,1,1],[795632,1,1,1],[795633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="grimstroke_spirit_walk" && s.kind==="modifier_stunned" && s.from===793.633);
   assert.ok(status);
   const interval={"from":793.633,"end":795.633,"target":0,"expectedEnd":795.633,"kind":"modifier_stunned","skill":"grimstroke_spirit_walk","mask":15,"flags":0,"removed":795.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"grimstroke_spirit_walk","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','casts',{"at":144800,"views":[[144799,0,0,0],[144800,1,1,1],[145559,1,1,1],[145560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="grimstroke_ink_creature" && r.cast===77 && r.actor===7);
   const expected={"key":"grimstroke_ink_creature","item":false,"actor":7,"point":[23053,12292],"aim":[23130,12128],"origin":[23053,12292],"at":144800,"cast":77,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23054,12292]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','hits',{"at":144867,"views":[[144866,0,0,0],[144867,1,1,1],[145226,1,1,1],[145227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="grimstroke_ink_creature" && r.at===144867 && r.actor===7 && r.target===2);
   const expected={"key":"grimstroke_ink_creature","actor":7,"at":144867,"target":2,"point":[23130,12128],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[23131,12128]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
