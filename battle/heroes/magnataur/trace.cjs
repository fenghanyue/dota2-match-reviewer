// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169723650':[
  ['magnataur_empower','badges',{"at":1133933,"views":[[1133932,0,0,0],[1133933,1,1,0],[1172932,1,1,0],[1172933,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_magnataur_empower");
   const status=statuses[1].find(s=>s.skill==="magnataur_empower" && s.kind==="modifier_magnataur_empower" && s.from===1133.933);
   assert.ok(status);
   const interval={"from":1133.933,"end":1172.933,"target":1,"expectedEnd":1172.933,"kind":"modifier_magnataur_empower","skill":"magnataur_empower","mask":5,"flags":0,"removed":1172.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_magnataur_empower","skill":"magnataur_empower","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['magnataur_reverse_polarity','badges',{"at":1606033,"views":[[1606032,0,0,0],[1606033,1,1,1],[1609732,1,1,0],[1609733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_magnataur_reverse_polarity_stun");
   const status=statuses[0].find(s=>s.skill==="magnataur_reverse_polarity" && s.kind==="modifier_magnataur_reverse_polarity_stun" && s.from===1606.033);
   assert.ok(status);
   const interval={"from":1606.033,"end":1609.733,"target":0,"expectedEnd":1609.7220000999998,"kind":"modifier_magnataur_reverse_polarity_stun","skill":"magnataur_reverse_polarity","mask":15,"flags":0,"removed":1609.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_magnataur_reverse_polarity_stun","skill":"magnataur_reverse_polarity","rank":1,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['magnataur_shockwave','badges',{"at":1165733,"views":[[1165732,0,0,0],[1165733,1,1,1],[1165932,1,1,1],[1165933,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_magnataur_shockwave_pull");
   const status=statuses[0].find(s=>s.skill==="magnataur_shockwave" && s.kind==="modifier_magnataur_shockwave_pull" && s.from===1165.733);
   assert.ok(status);
   const interval={"from":1165.733,"end":1165.933,"target":0,"expectedEnd":1165.9389999999999,"kind":"modifier_magnataur_shockwave_pull","skill":"magnataur_shockwave","mask":15,"flags":16,"removed":1165.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_magnataur_shockwave_pull","skill":"magnataur_shockwave","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['magnataur_shockwave','flights',{"at":38500,"views":[[38066,0,0,0],[38067,1,0,0],[38500,1,1,0],[38932,1,1,0],[38933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="magnataur_shockwave" && r.cast===11 && r.handle===66);
   const expected={"key":"magnataur_shockwave","actor":2,"target":-1,"attack":false,"head":[10144.09583631,21008.896417000004],"tail":[10016.61213951,20687.668657000002],"cone":[9914.094,20429.348,200,200],"cast":11,"handle":66,"from":38067,"targetHandle":0,"origin":[9914.094,20429.348]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:67}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['magnataur_skewer','badges',{"at":692367,"views":[[692366,0,0,0],[692367,1,1,1],[694866,1,0,1],[694867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_magnataur_skewer_slow");
   const status=statuses[5].find(s=>s.skill==="magnataur_skewer" && s.kind==="modifier_magnataur_skewer_slow" && s.from===692.367);
   assert.ok(status);
   const interval={"from":692.367,"end":694.867,"target":5,"expectedEnd":695.617,"kind":"modifier_magnataur_skewer_slow","skill":"magnataur_skewer","mask":15,"flags":0,"removed":694.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_magnataur_skewer_slow","skill":"magnataur_skewer","rank":5,"benefit":null};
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
