// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['muerta_dead_shot','badges',{"at":1416833,"views":[[1416832,0,0,0],[1416833,1,0,1],[1418099,1,0,0],[1418100,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_muerta_dead_shot_fear");
   const status=statuses[0].find(s=>s.skill==="muerta_dead_shot" && s.kind==="modifier_muerta_dead_shot_fear" && s.from===1416.833);
   assert.ok(status);
   const interval={"from":1416.833,"end":1418.1,"target":0,"expectedEnd":1418.083,"kind":"modifier_muerta_dead_shot_fear","skill":"muerta_dead_shot","mask":15,"flags":4,"removed":1418.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_dead_shot_fear","skill":"muerta_dead_shot","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_gunslinger','badges',{"at":111633,"views":[[111632,0,0,0],[111633,1,0,1],[112032,1,0,1],[112033,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_muerta_gunslinger");
   const status=statuses[7].find(s=>s.skill==="muerta_gunslinger" && s.kind==="modifier_muerta_gunslinger" && s.from===111.633);
   assert.ok(status);
   const interval={"from":111.633,"end":112.033,"target":7,"expectedEnd":null,"kind":"modifier_muerta_gunslinger","skill":"muerta_gunslinger","mask":10,"flags":0,"removed":112.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_gunslinger","skill":"muerta_gunslinger","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_pierce_the_veil','badges',{"at":655267,"views":[[655266,0,0,0],[655267,1,1,1],[663366,1,1,1],[663367,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_muerta_pierce_the_veil_buff");
   const status=statuses[7].find(s=>s.skill==="muerta_pierce_the_veil" && s.kind==="modifier_muerta_pierce_the_veil_buff" && s.from===655.267);
   assert.ok(status);
   const interval={"from":655.267,"end":663.367,"target":7,"expectedEnd":663.6170000000001,"kind":"modifier_muerta_pierce_the_veil_buff","skill":"muerta_pierce_the_veil","mask":15,"flags":0,"removed":663.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_pierce_the_veil_buff","skill":"muerta_pierce_the_veil","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_the_calling','badges',{"at":657833,"views":[[657832,0,0,0],[657833,1,1,1],[663332,1,1,1],[663333,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_muerta_the_calling_aura_slow");
   const status=statuses[0].find(s=>s.skill==="muerta_the_calling" && s.kind==="modifier_muerta_the_calling_aura_slow" && s.from===657.833 && s.auraSerial===17712);
   assert.ok(status);
   const interval={"from":657.833,"end":663.333,"target":0,"expectedEnd":658.333,"kind":"modifier_muerta_the_calling_aura_slow","skill":"muerta_the_calling","mask":15,"flags":8,"removed":663.333,"auraSerial":17712};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_the_calling_aura_slow","skill":"muerta_the_calling","rank":5,"benefit":null};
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
 '9166189874':[
  ['muerta_spectral_slug','badges',{"at":2065167,"views":[[2065166,0,0,0],[2065167,1,1,1],[2067432,1,1,1],[2067433,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_muerta_spectral_slug_ethereal");
   const status=statuses[0].find(s=>s.skill==="muerta_spectral_slug" && s.kind==="modifier_muerta_spectral_slug_ethereal" && s.from===2065.167);
   assert.ok(status);
   const interval={"from":2065.167,"end":2067.433,"target":0,"expectedEnd":2067.417,"kind":"modifier_muerta_spectral_slug_ethereal","skill":"muerta_spectral_slug","mask":15,"flags":0,"removed":2067.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_spectral_slug_ethereal","skill":"muerta_spectral_slug","rank":5,"benefit":null};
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
