// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['enraged_wildkin_toughness_aura','badges',{"at":1978967,"views":[[1978966,0,0,0],[1978967,1,0,0],[1996866,1,0,0],[1996867,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_enraged_wildkin_toughness_aura_bonus");
   const status=statuses[0].find(s=>s.skill==="enraged_wildkin_toughness_aura" && s.kind==="modifier_enraged_wildkin_toughness_aura_bonus" && s.from===1978.967 && s.auraSerial===153723);
   assert.ok(status);
   const interval={"from":1978.967,"end":1996.867,"target":0,"expectedEnd":1979.467,"kind":"modifier_enraged_wildkin_toughness_aura_bonus","skill":"enraged_wildkin_toughness_aura","mask":15,"flags":8,"removed":1996.867,"auraSerial":153723};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_enraged_wildkin_toughness_aura_bonus","skill":"enraged_wildkin_toughness_aura","rank":5,"benefit":null};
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
