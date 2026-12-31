// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['lina_dragon_slave','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="lina_dragon_slave" && r.cast===47 && r.handle===471);
   const expected={"key":"lina_dragon_slave","actor":5,"target":-1,"attack":false,"head":[21729.090384509,11703.9411595],"tail":[21727.093710989,12090.815999499999],"cone":[21726.32,12240.73,275,237.54911701342297],"cast":47,"handle":471,"from":96133,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(96466);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:472}),assert.AssertionError);
   const views=[[96132,0,0,0],[96133,1,0,1],[96466,1,0,1],[96799,1,0,1],[96800,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lina_laguna_blade','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lina_laguna_blade" && r.cast===707 && r.owner===12141866);
   const expected={"key":"lina_laguna_blade","actor":5,"target":0,"cast":707,"owner":12141866,"point":[20836.51,10806.043],"axis":[21091,10083],"radius":0,"from":598500};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(598500);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[598499,0,0,0],[598500,1,0,1],[598766,1,0,1],[598767,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lina_light_strike_array','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lina_light_strike_array" && r.cast===7 && r.owner===9586452);
   const expected={"key":"lina_light_strike_array","actor":5,"cast":7,"owner":9586452,"point":[21495,11653.625],"radius":250,"warning":true,"from":42167,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(42167);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   const views=[[42166,0,0,0],[42167,1,0,1],[42666,1,0,1],[42667,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lina_light_strike_array','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="lina_light_strike_array" && s.kind==="modifier_stunned" && s.from===192.167);
   assert.ok(status);
   const interval={"from":192.167,"end":193.367,"target":0,"expectedEnd":193.367,"kind":"modifier_stunned","skill":"lina_light_strike_array","mask":15,"flags":1,"removed":193.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"lina_light_strike_array","rank":1,"detail":"lina-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(192167);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[192166,0,0,0],[192167,1,1,1],[193366,1,1,1],[193367,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
