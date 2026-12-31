// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['doom_bringer_devour','badges',{"at":484000,"views":[[483999,0,0,0],[484000,1,1,0],[549999,1,1,0],[550000,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_doom_bringer_devour");
   const status=statuses[4].find(s=>s.skill==="doom_bringer_devour" && s.kind==="modifier_doom_bringer_devour" && s.from===484);
   assert.ok(status);
   const interval={"from":484,"end":550,"target":4,"expectedEnd":550,"kind":"modifier_doom_bringer_devour","skill":"doom_bringer_devour","mask":5,"flags":0,"removed":550};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_doom_bringer_devour","skill":"doom_bringer_devour","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_doom','badges',{"at":1155867,"views":[[1155866,0,0,0],[1155867,1,1,1],[1156632,1,1,1],[1156633,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_doom_bringer_doom_aura_enemy");
   const status=statuses[5].find(s=>s.skill==="doom_bringer_doom" && s.kind==="modifier_doom_bringer_doom_aura_enemy" && s.from===1155.867);
   assert.ok(status);
   const interval={"from":1155.867,"end":1156.633,"target":5,"expectedEnd":null,"kind":"modifier_doom_bringer_doom_aura_enemy","skill":"doom_bringer_doom","mask":15,"flags":0,"removed":1156.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_doom_bringer_doom_aura_enemy","skill":"doom_bringer_doom","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_infernal_blade','badges',{"at":1077033,"views":[[1077032,0,0,0],[1077033,1,1,1],[1077899,1,1,1],[1077900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bashed");
   const status=statuses[5].find(s=>s.skill==="doom_bringer_infernal_blade" && s.kind==="modifier_bashed" && s.from===1077.033);
   assert.ok(status);
   const interval={"from":1077.033,"end":1077.9,"target":5,"expectedEnd":1077.8929999999998,"kind":"modifier_bashed","skill":"doom_bringer_infernal_blade","mask":15,"flags":0,"removed":1077.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bashed","skill":"doom_bringer_infernal_blade","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_lvl_pain','badges',{"at":2318634,"views":[[2318633,0,0,0],[2318634,1,1,1],[2321133,1,1,1],[2321134,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_doom_bringer_lvl_pain_debuff");
   const status=statuses[0].find(s=>s.skill==="doom_bringer_lvl_pain" && s.kind==="modifier_doom_bringer_lvl_pain_debuff" && s.from===2318.634);
   assert.ok(status);
   const interval={"from":2318.634,"end":2321.134,"target":0,"expectedEnd":2321.134,"kind":"modifier_doom_bringer_lvl_pain_debuff","skill":"doom_bringer_lvl_pain","mask":15,"flags":0,"removed":2321.134};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_doom_bringer_lvl_pain_debuff","skill":"doom_bringer_lvl_pain","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_scorched_earth','badges',{"at":81600,"views":[[81599,0,0,0],[81600,1,1,1],[91599,1,1,1],[91600,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_doom_bringer_scorched_earth_effect");
   const status=statuses[4].find(s=>s.skill==="doom_bringer_scorched_earth" && s.kind==="modifier_doom_bringer_scorched_earth_effect" && s.from===81.6);
   assert.ok(status);
   const interval={"from":81.6,"end":91.6,"target":4,"expectedEnd":null,"kind":"modifier_doom_bringer_scorched_earth_effect","skill":"doom_bringer_scorched_earth","mask":15,"flags":0,"removed":91.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_doom_bringer_scorched_earth_effect","skill":"doom_bringer_scorched_earth","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_doom','casts',{"at":895933,"views":[[895932,0,0,0],[895933,1,1,1],[896692,1,1,1],[896693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="doom_bringer_doom" && r.cast===743 && r.actor===4);
   const expected={"key":"doom_bringer_doom","item":false,"actor":4,"point":[10322,17036],"aim":[10139,16785],"origin":[10322,17036],"at":895933,"cast":743,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10323,17036]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_doom','hits',{"at":895933,"views":[[895932,0,0,0],[895933,1,1,1],[896292,1,1,1],[896293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="doom_bringer_doom" && r.at===895933 && r.actor===4 && r.target===9);
   const expected={"key":"doom_bringer_doom","actor":4,"at":895933,"target":9,"point":[10139,16785],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10140,16785]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_scorched_earth','casts',{"at":81600,"views":[[81599,0,0,0],[81600,1,1,1],[82359,1,1,1],[82360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="doom_bringer_scorched_earth" && r.cast===40 && r.actor===4);
   const expected={"key":"doom_bringer_scorched_earth","item":false,"actor":4,"point":[10763,21721],"aim":null,"origin":[10763,21721],"at":81600,"cast":40,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10764,21721]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['doom_bringer_scorched_earth','hits',{"at":82600,"views":[[82599,0,0,0],[82600,1,1,0],[82959,1,1,0],[82960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="doom_bringer_scorched_earth" && r.at===82600 && r.actor===4 && r.target===7);
   const expected={"key":"doom_bringer_scorched_earth","actor":4,"at":82600,"target":7,"point":[11117,22101],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11118,22101]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
