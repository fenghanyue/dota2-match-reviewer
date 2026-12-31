// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522960':[
  ['templar_assassin_meld','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_templar_assassin_meld");
   const status=statuses[3].find(s=>s.skill==="templar_assassin_meld" && s.kind==="modifier_templar_assassin_meld" && s.from===37.633);
   assert.ok(status);
   const interval={"from":37.633,"end":38.333,"target":3,"expectedEnd":null,"kind":"modifier_templar_assassin_meld","skill":"templar_assassin_meld","mask":15,"flags":0,"removed":38.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_templar_assassin_meld","skill":"templar_assassin_meld","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(37633);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[37632,0,0,0],[37633,1,1,0],[38332,1,1,0],[38333,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['templar_assassin_meld','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="templar_assassin_meld" && r.cast===32 && r.handle===1073741917);
   const expected={"key":"templar_assassin_meld","actor":3,"target":-1,"attack":false,"head":[22221.556390977443,10810.270676691729],"tail":[22158,10713],"cast":32,"handle":1073741917,"from":38133,"targetHandle":672360};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(38250);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741918}),assert.AssertionError);
   const views=[[38132,0,0,0],[38133,1,0,0],[38250,1,0,0],[38366,1,0,0],[38367,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['templar_assassin_psionic_trap','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="templar_assassin_psionic_trap" && r.cast===464 && r.owner===9192319);
   const expected={"key":"templar_assassin_psionic_trap","actor":3,"cast":464,"owner":9192319,"point":[14069.8125,8031.4688],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_templar_assassin_psionic_trap","axis":null,"phase":0,"normal":-1000,"from":468700};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(468700);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[468699,0,0,0],[468700,1,1,0],[474799,1,1,0],[474800,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['templar_assassin_psionic_trap','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_templar_assassin_trap_slow");
   const status=statuses[5].find(s=>s.skill==="templar_assassin_psionic_trap" && s.kind==="modifier_templar_assassin_trap_slow" && s.from===1562.867);
   assert.ok(status);
   const interval={"from":1562.867,"end":1567.867,"target":5,"expectedEnd":1567.867,"kind":"modifier_templar_assassin_trap_slow","skill":"templar_assassin_psionic_trap","mask":15,"flags":0,"removed":1567.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_templar_assassin_trap_slow","skill":"templar_assassin_psionic_trap","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1562867);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1562866,0,0,0],[1562867,1,0,1],[1567866,1,0,1],[1567867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['templar_assassin_refraction','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_templar_assassin_refraction_damage");
   const status=statuses[3].find(s=>s.skill==="templar_assassin_refraction" && s.kind==="modifier_templar_assassin_refraction_damage" && s.from===799.9);
   assert.ok(status);
   const interval={"from":799.9,"end":800.933,"target":3,"expectedEnd":816.9,"kind":"modifier_templar_assassin_refraction_damage","skill":"templar_assassin_refraction","mask":15,"flags":0,"removed":800.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_templar_assassin_refraction_damage","skill":"templar_assassin_refraction","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(799900);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[799899,0,0,0],[799900,1,1,1],[800932,1,1,1],[800933,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
