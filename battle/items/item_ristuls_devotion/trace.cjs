// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_ristuls_devotion','badges',{"at":1369733,"views":[[1369732,0,0,0],[1369733,1,1,0],[1415132,1,1,0],[1415133,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_ristuls_devotion_aura");
   const status=statuses[0].find(s=>s.skill==="item_ristuls_devotion" && s.kind==="modifier_item_ristuls_devotion_aura" && s.from===1369.733 && s.auraSerial===51595);
   assert.ok(status);
   const interval={"from":1369.733,"end":1415.133,"target":0,"expectedEnd":1370.233,"kind":"modifier_item_ristuls_devotion_aura","skill":"item_ristuls_devotion","mask":5,"flags":8,"removed":1415.133,"auraSerial":51595};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_ristuls_devotion_aura","skill":"item_ristuls_devotion","rank":5,"benefit":null};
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
