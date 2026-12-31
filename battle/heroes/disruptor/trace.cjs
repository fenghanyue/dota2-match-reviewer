// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['disruptor_glimpse','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_silence");
   const status=statuses[0].find(s=>s.skill==="disruptor_glimpse" && s.kind==="modifier_silence" && s.from===397.533);
   assert.ok(status);
   const interval={"from":397.533,"end":397.567,"target":0,"expectedEnd":null,"kind":"modifier_silence","skill":"disruptor_glimpse","mask":15,"flags":4,"removed":397.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_silence","skill":"disruptor_glimpse","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(397533);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[397532,0,0,0],[397533,1,1,1],[397566,1,1,1],[397567,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['disruptor_kinetic_fence','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="disruptor_kinetic_fence" && r.cast===11358 && r.owner===7950235);
   const expected={"key":"disruptor_kinetic_fence","actor":8,"cast":11358,"owner":7950235,"point":[15167.8125,16254.75],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":5900,"from":4219834};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(4219834);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[4219833,0,0,0],[4219834,1,0,1],[4225733,1,0,1],[4225734,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['disruptor_kinetic_field','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="disruptor_kinetic_field" && r.cast===1030 && r.owner===6817563);
   const expected={"key":"disruptor_kinetic_field","actor":8,"cast":1030,"owner":6817563,"point":[12871.219,22317.188],"radius":350,"warning":true,"shape":1,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":3600,"from":463333};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(463333);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   const views=[[463332,0,0,0],[463333,1,1,1],[466932,1,1,1],[466933,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['disruptor_static_storm','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="disruptor_static_storm" && r.cast===1633 && r.owner===11995205);
   const expected={"key":"disruptor_static_storm","actor":8,"cast":1633,"owner":11995205,"point":[14201.0625,15426.844],"radius":550,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":6000,"from":709867};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(709867);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:551}),assert.AssertionError);
   const views=[[709866,0,0,0],[709867,1,1,1],[715866,1,0,1],[715867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['disruptor_static_storm','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_disruptor_static_storm");
   const status=statuses[0].find(s=>s.skill==="disruptor_static_storm" && s.kind==="modifier_disruptor_static_storm" && s.from===823.233 && s.auraSerial===26381);
   assert.ok(status);
   const interval={"from":823.233,"end":828.3,"target":0,"expectedEnd":823.2829999999999,"kind":"modifier_disruptor_static_storm","skill":"disruptor_static_storm","mask":15,"flags":12,"removed":828.3,"auraSerial":26381};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_disruptor_static_storm","skill":"disruptor_static_storm","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(823233);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[823232,0,0,0],[823233,1,1,1],[828299,1,1,1],[828300,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['disruptor_thunder_strike','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_disruptor_thunder_strike");
   const status=statuses[0].find(s=>s.skill==="disruptor_thunder_strike" && s.kind==="modifier_disruptor_thunder_strike" && s.from===391.4);
   assert.ok(status);
   const interval={"from":391.4,"end":397.4,"target":0,"expectedEnd":397.4,"kind":"modifier_disruptor_thunder_strike","skill":"disruptor_thunder_strike","mask":15,"flags":0,"removed":397.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_disruptor_thunder_strike","skill":"disruptor_thunder_strike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(391400);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[391399,0,0,0],[391400,1,1,1],[397399,1,1,1],[397400,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
