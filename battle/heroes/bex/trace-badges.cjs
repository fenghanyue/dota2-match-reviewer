// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['bex_cosmic_horrors','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bex_cosmic_horrors_rooted");
   const status=statuses[5].find(s=>s.skill==="bex_cosmic_horrors" && s.kind==="modifier_bex_cosmic_horrors_rooted" && s.from===67.967);
   assert.ok(status);
   const interval={"from":67.967,"end":68.967,"target":5,"expectedEnd":68.967,"kind":"modifier_bex_cosmic_horrors_rooted","skill":"bex_cosmic_horrors","mask":15,"flags":2,"removed":68.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_cosmic_horrors_rooted","skill":"bex_cosmic_horrors","rank":3,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(67967);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[67966,0,0,0],[67967,1,1,1],[68966,1,1,1],[68967,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_eldritch_grasp','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bex_eldritch_grasp");
   const status=statuses[0].find(s=>s.skill==="bex_eldritch_grasp" && s.kind==="modifier_bex_eldritch_grasp" && s.from===2146.3);
   assert.ok(status);
   const interval={"from":2146.3,"end":2149.3,"target":0,"expectedEnd":2149.3,"kind":"modifier_bex_eldritch_grasp","skill":"bex_eldritch_grasp","mask":15,"flags":0,"removed":2149.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_eldritch_grasp","skill":"bex_eldritch_grasp","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2146300);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2146299,0,0,0],[2146300,1,1,1],[2149299,1,1,1],[2149300,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_engorge','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_bex_engorge");
   const status=statuses[4].find(s=>s.skill==="bex_engorge" && s.kind==="modifier_bex_engorge" && s.from===535.8);
   assert.ok(status);
   const interval={"from":535.8,"end":537.8,"target":4,"expectedEnd":537.8,"kind":"modifier_bex_engorge","skill":"bex_engorge","mask":15,"flags":0,"removed":537.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_engorge","skill":"bex_engorge","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(535800);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[535799,0,0,0],[535800,1,1,1],[537799,1,1,1],[537800,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_howling_mass','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_bex_howling_mass");
   const status=statuses[4].find(s=>s.skill==="bex_howling_mass" && s.kind==="modifier_bex_howling_mass" && s.from===530.633);
   assert.ok(status);
   const interval={"from":530.633,"end":543.133,"target":4,"expectedEnd":543.133,"kind":"modifier_bex_howling_mass","skill":"bex_howling_mass","mask":15,"flags":16,"removed":545.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_howling_mass","skill":"bex_howling_mass","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(530633);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[530632,0,0,0],[530633,1,1,1],[543132,1,1,0],[543133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_madness','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bex_madness_debuff");
   const status=statuses[5].find(s=>s.skill==="bex_madness" && s.kind==="modifier_bex_madness_debuff" && s.from===369.2);
   assert.ok(status);
   const interval={"from":369.2,"end":369.867,"target":5,"expectedEnd":371.7,"kind":"modifier_bex_madness_debuff","skill":"bex_madness","mask":15,"flags":4,"removed":369.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_madness_debuff","skill":"bex_madness","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(369200);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[369199,0,0,0],[369200,1,1,0],[369866,1,1,0],[369867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_shriek','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_bex_shriek");
   const status=statuses[4].find(s=>s.skill==="bex_shriek" && s.kind==="modifier_bex_shriek" && s.from===90.5);
   assert.ok(status);
   const interval={"from":90.5,"end":94.5,"target":4,"expectedEnd":94.5,"kind":"modifier_bex_shriek","skill":"bex_shriek","mask":15,"flags":16,"removed":94.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_shriek","skill":"bex_shriek","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(90500);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[90499,0,0,0],[90500,1,1,1],[94499,1,1,1],[94500,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165249190':[
  ['bex_tendril','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bex_tendril_slow");
   const status=statuses[0].find(s=>s.skill==="bex_tendril" && s.kind==="modifier_bex_tendril_slow" && s.from===1487.333);
   assert.ok(status);
   const interval={"from":1487.333,"end":1487.6,"target":0,"expectedEnd":1487.583,"kind":"modifier_bex_tendril_slow","skill":"bex_tendril","mask":15,"flags":0,"removed":1487.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_tendril_slow","skill":"bex_tendril","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1487333);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1487332,0,0,0],[1487333,1,0,0],[1487599,1,0,0],[1487600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
