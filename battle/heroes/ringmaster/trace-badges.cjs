// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_summon_unicycle','badges',{"at":429867,"views":[[429866,0,0,0],[429867,1,1,0],[431132,1,1,0],[431133,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_ringmaster_unicycle_movement");
   const status=statuses[3].find(s=>s.skill==="ringmaster_summon_unicycle" && s.kind==="modifier_ringmaster_unicycle_movement" && s.from===429.867);
   assert.ok(status);
   const interval={"from":429.867,"end":431.133,"target":3,"expectedEnd":444.867,"kind":"modifier_ringmaster_unicycle_movement","skill":"ringmaster_summon_unicycle","mask":13,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_unicycle_movement","skill":"ringmaster_summon_unicycle","rank":4,"benefit":true,"detail":"rm-ride"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_tame_the_beasts','badges',{"at":241800,"views":[[241799,0,0,0],[241800,1,1,1],[242599,1,1,1],[242600,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ringmaster_tame_the_beasts_fear");
   const status=statuses[5].find(s=>s.skill==="ringmaster_tame_the_beasts" && s.kind==="modifier_ringmaster_tame_the_beasts_fear" && s.from===241.8);
   assert.ok(status);
   const interval={"from":241.8,"end":242.6,"target":5,"expectedEnd":242.6,"kind":"modifier_ringmaster_tame_the_beasts_fear","skill":"ringmaster_tame_the_beasts","mask":15,"flags":1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_tame_the_beasts_fear","skill":"ringmaster_tame_the_beasts","rank":1,"benefit":false,"detail":"rm-fear"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_the_box','badges',{"at":1568133,"views":[[1568132,0,0,0],[1568133,1,1,1],[1570532,1,1,1],[1570533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_ringmaster_the_box_buff");
   const status=statuses[0].find(s=>s.skill==="ringmaster_the_box" && s.kind==="modifier_ringmaster_the_box_buff" && s.from===1568.133);
   assert.ok(status);
   const interval={"from":1568.133,"end":1570.533,"target":0,"expectedEnd":1570.533,"kind":"modifier_ringmaster_the_box_buff","skill":"ringmaster_the_box","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_the_box_buff","skill":"ringmaster_the_box","rank":4,"benefit":true,"detail":"rm-box"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['ringmaster_wheel','badges',{"at":679067,"views":[[679066,0,0,0],[679067,1,1,1],[679399,1,1,1],[679400,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ringmaster_wheel_knockback");
   const status=statuses[5].find(s=>s.skill==="ringmaster_wheel" && s.kind==="modifier_ringmaster_wheel_knockback" && s.from===679.067);
   assert.ok(status);
   const interval={"from":679.067,"end":679.4,"target":5,"expectedEnd":679.417,"kind":"modifier_ringmaster_wheel_knockback","skill":"ringmaster_wheel","mask":15,"flags":1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_wheel_knockback","skill":"ringmaster_wheel","rank":1,"benefit":false,"detail":"rm-knock"};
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
