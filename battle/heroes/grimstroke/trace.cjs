// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['grimstroke_dark_artistry','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_dark_artistry_slow");
   const status=statuses[0].find(s=>s.skill==="grimstroke_dark_artistry" && s.kind==="modifier_grimstroke_dark_artistry_slow" && s.from===1318.267);
   assert.ok(status);
   const interval={"from":1318.267,"end":1320.033,"target":0,"expectedEnd":1320.017,"kind":"modifier_grimstroke_dark_artistry_slow","skill":"grimstroke_dark_artistry","mask":15,"flags":0,"removed":1320.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_dark_artistry_slow","skill":"grimstroke_dark_artistry","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1318267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1318266,0,0,0],[1318267,1,1,1],[1320032,1,1,1],[1320033,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="grimstroke_ink_creature" && r.cast===77 && r.owner===3492067);
   const expected={"key":"grimstroke_ink_creature","actor":7,"cast":77,"owner":3492067,"point":[23127.688,12133.5625],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":0,"from":144800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(144800);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[144799,0,0,0],[144800,1,1,1],[148332,1,1,1],[148333,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_ink_creature_debuff");
   const status=statuses[0].find(s=>s.skill==="grimstroke_ink_creature" && s.kind==="modifier_grimstroke_ink_creature_debuff" && s.from===790.5);
   assert.ok(status);
   const interval={"from":790.5,"end":795.5,"target":0,"expectedEnd":795.5,"kind":"modifier_grimstroke_ink_creature_debuff","skill":"grimstroke_ink_creature","mask":15,"flags":4,"removed":795.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_ink_creature_debuff","skill":"grimstroke_ink_creature","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(790500);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[790499,0,0,0],[790500,1,1,1],[795499,1,1,1],[795500,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_creature','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="grimstroke_ink_creature" && r.cast===161 && r.handle===1073743921);
   const expected={"key":"grimstroke_ink_creature","actor":-1,"target":7,"attack":false,"head":[21036.925373134327,10829.611940298508],"tail":[21190.571428571428,10690.646616541353],"cast":161,"handle":1073743921,"from":287800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(288033);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073743922}),assert.AssertionError);
   const views=[[287799,0,0,0],[287800,1,0,0],[288033,1,0,0],[288266,1,0,0],[288267,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_ink_trail','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_ink_trail_debuff");
   const status=statuses[0].find(s=>s.skill==="grimstroke_ink_trail" && s.kind==="modifier_grimstroke_ink_trail_debuff" && s.from===790.5);
   assert.ok(status);
   const interval={"from":790.5,"end":794.5,"target":0,"expectedEnd":794.5,"kind":"modifier_grimstroke_ink_trail_debuff","skill":"grimstroke_ink_trail","mask":15,"flags":0,"removed":802.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_ink_trail_debuff","skill":"grimstroke_ink_trail","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(790500);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[790499,0,0,0],[790500,1,1,1],[794499,1,1,1],[794500,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_soul_chain','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_grimstroke_soul_chain");
   const status=statuses[0].find(s=>s.skill==="grimstroke_soul_chain" && s.kind==="modifier_grimstroke_soul_chain" && s.from===894.267);
   assert.ok(status);
   const interval={"from":894.267,"end":900.267,"target":0,"expectedEnd":null,"kind":"modifier_grimstroke_soul_chain","skill":"grimstroke_soul_chain","mask":15,"flags":0,"removed":900.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_grimstroke_soul_chain","skill":"grimstroke_soul_chain","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(894267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[894266,0,0,0],[894267,1,1,1],[900266,1,1,1],[900267,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['grimstroke_spirit_walk','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="grimstroke_spirit_walk" && s.kind==="modifier_stunned" && s.from===793.633);
   assert.ok(status);
   const interval={"from":793.633,"end":795.633,"target":0,"expectedEnd":795.633,"kind":"modifier_stunned","skill":"grimstroke_spirit_walk","mask":15,"flags":0,"removed":795.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"grimstroke_spirit_walk","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(793633);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[793632,0,0,0],[793633,1,1,1],[795632,1,1,1],[795633,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
