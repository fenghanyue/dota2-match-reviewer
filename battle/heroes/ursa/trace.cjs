// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165841397':[
  ['ursa_earthshock','badges',{"at":229600,"views":[[229599,0,0,0],[229600,1,1,1],[233099,1,1,1],[233100,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ursa_earthshock");
   const status=statuses[5].find(s=>s.skill==="ursa_earthshock" && s.kind==="modifier_ursa_earthshock" && s.from===229.6);
   assert.ok(status);
   const interval={"from":229.6,"end":233.1,"target":5,"expectedEnd":233.1,"kind":"modifier_ursa_earthshock","skill":"ursa_earthshock","mask":15,"flags":0,"removed":233.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ursa_earthshock","skill":"ursa_earthshock","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ursa_enrage','badges',{"at":556633,"views":[[556632,0,0,0],[556633,1,1,1],[560632,1,1,1],[560633,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_ursa_enrage");
   const status=statuses[3].find(s=>s.skill==="ursa_enrage" && s.kind==="modifier_ursa_enrage" && s.from===556.633);
   assert.ok(status);
   const interval={"from":556.633,"end":560.633,"target":3,"expectedEnd":560.633,"kind":"modifier_ursa_enrage","skill":"ursa_enrage","mask":15,"flags":0,"removed":560.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ursa_enrage","skill":"ursa_enrage","rank":4,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ursa_fury_swipes','badges',{"at":58767,"views":[[58766,0,0,0],[58767,1,1,1],[66766,1,1,1],[66767,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ursa_fury_swipes_damage_increase");
   const status=statuses[5].find(s=>s.skill==="ursa_fury_swipes" && s.kind==="modifier_ursa_fury_swipes_damage_increase" && s.from===58.767);
   assert.ok(status);
   const interval={"from":58.767,"end":66.767,"target":5,"expectedEnd":66.767,"kind":"modifier_ursa_fury_swipes_damage_increase","skill":"ursa_fury_swipes","mask":15,"flags":0,"removed":66.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ursa_fury_swipes_damage_increase","skill":"ursa_fury_swipes","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ursa_overpower','badges',{"at":291367,"views":[[291366,0,0,0],[291367,1,1,1],[292899,1,1,1],[292900,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_ursa_overpower");
   const status=statuses[3].find(s=>s.skill==="ursa_overpower" && s.kind==="modifier_ursa_overpower" && s.from===291.367);
   assert.ok(status);
   const interval={"from":291.367,"end":292.9,"target":3,"expectedEnd":311.367,"kind":"modifier_ursa_overpower","skill":"ursa_overpower","mask":15,"flags":0,"removed":292.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ursa_overpower","skill":"ursa_overpower","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
