// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522945':[
  ['necrolyte_death_pulse','flights',{"at":39083,"views":[[39066,0,0,0],[39067,1,0,0],[39083,1,0,0],[39099,1,0,0],[39100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="necrolyte_death_pulse" && r.cast===11 && r.handle===1073741904);
   const expected={"key":"necrolyte_death_pulse","actor":0,"target":0,"attack":false,"head":[15994,16223],"tail":[15994,16223],"cast":11,"handle":1073741904,"from":39067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741905}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_death_seeker','badges',{"at":1037933,"views":[[1037932,0,0,0],[1037933,1,1,1],[1038032,1,1,1],[1038033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_death_seeker_out_of_world");
   const status=statuses[0].find(s=>s.skill==="necrolyte_death_seeker" && s.kind==="modifier_death_seeker_out_of_world" && s.from===1037.933);
   assert.ok(status);
   const interval={"from":1037.933,"end":1038.033,"target":0,"expectedEnd":null,"kind":"modifier_death_seeker_out_of_world","skill":"necrolyte_death_seeker","mask":15,"flags":0,"removed":1038.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_death_seeker_out_of_world","skill":"necrolyte_death_seeker","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_death_seeker','flights',{"at":1037966,"views":[[1037932,0,0,0],[1037933,1,0,0],[1037966,1,0,0],[1037999,1,0,0],[1038000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="necrolyte_death_seeker" && r.cast===1146 && r.handle===7251);
   const expected={"key":"necrolyte_death_seeker","actor":0,"target":-1,"attack":false,"head":[22911.33554001,13633.9103083],"tail":[22938.36,13658.146],"cast":1146,"handle":7251,"from":1037933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:7252}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_ghost_shroud','badges',{"at":700967,"views":[[700966,0,0,0],[700967,1,1,1],[701899,1,1,1],[701900,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_necrolyte_ghost_shroud_active");
   const status=statuses[0].find(s=>s.skill==="necrolyte_ghost_shroud" && s.kind==="modifier_necrolyte_ghost_shroud_active" && s.from===700.967);
   assert.ok(status);
   const interval={"from":700.967,"end":701.9,"target":0,"expectedEnd":null,"kind":"modifier_necrolyte_ghost_shroud_active","skill":"necrolyte_ghost_shroud","mask":15,"flags":0,"removed":701.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_necrolyte_ghost_shroud_active","skill":"necrolyte_ghost_shroud","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_heartstopper_aura','badges',{"at":561000,"views":[[560999,0,0,0],[561000,1,1,1],[568466,1,1,1],[568467,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_necrolyte_heartstopper_aura_effect");
   const status=statuses[5].find(s=>s.skill==="necrolyte_heartstopper_aura" && s.kind==="modifier_necrolyte_heartstopper_aura_effect" && s.from===561 && s.auraSerial===16346);
   assert.ok(status);
   const interval={"from":561,"end":568.467,"target":5,"expectedEnd":561.5,"kind":"modifier_necrolyte_heartstopper_aura_effect","skill":"necrolyte_heartstopper_aura","mask":15,"flags":8,"removed":568.467,"auraSerial":16346};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_necrolyte_heartstopper_aura_effect","skill":"necrolyte_heartstopper_aura","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_reapers_scythe','badges',{"at":570433,"views":[[570432,0,0,0],[570433,1,1,1],[571999,1,1,1],[572000,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_necrolyte_reapers_scythe");
   const status=statuses[5].find(s=>s.skill==="necrolyte_reapers_scythe" && s.kind==="modifier_necrolyte_reapers_scythe" && s.from===570.433);
   assert.ok(status);
   const interval={"from":570.433,"end":572,"target":5,"expectedEnd":571.983,"kind":"modifier_necrolyte_reapers_scythe","skill":"necrolyte_reapers_scythe","mask":15,"flags":0,"removed":572};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_necrolyte_reapers_scythe","skill":"necrolyte_reapers_scythe","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_sadist','badges',{"at":27633,"views":[[27632,0,0,0],[27633,1,1,1],[35632,1,1,1],[35633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_necrolyte_sadist_counter");
   const status=statuses[0].find(s=>s.skill==="necrolyte_sadist" && s.kind==="modifier_necrolyte_sadist_counter" && s.from===27.633);
   assert.ok(status);
   const interval={"from":27.633,"end":35.633,"target":0,"expectedEnd":null,"kind":"modifier_necrolyte_sadist_counter","skill":"necrolyte_sadist","mask":15,"flags":0,"removed":35.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_necrolyte_sadist_counter","skill":"necrolyte_sadist","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_sadist','innates',{"at":27600,"views":[[27599,1,1,0],[27600,1,1,0],[35599,1,1,0],[35600,1,1,0]],"slot":0},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(0,ms/1000,side).filter(r=>r.key==="necrolyte_sadist");
   const expected={"key":"necrolyte_sadist"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":925,"at":27.6,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_death_pulse','casts',{"at":39100,"views":[[39099,0,0,0],[39100,1,1,1],[39859,1,1,1],[39860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="necrolyte_death_pulse" && r.cast===11 && r.actor===0);
   const expected={"key":"necrolyte_death_pulse","item":false,"actor":0,"point":[15994,16223],"aim":null,"origin":[15994,16223],"at":39100,"cast":11,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15995,16223]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_death_pulse','hits',{"at":39867,"views":[[39866,0,0,0],[39867,1,1,1],[40226,1,1,1],[40227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="necrolyte_death_pulse" && r.at===39867 && r.actor===0 && r.target===9);
   const expected={"key":"necrolyte_death_pulse","actor":0,"at":39867,"target":9,"point":[16116,16498],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16117,16498]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['necrolyte_death_seeker','casts',{"at":1037933,"views":[[1037932,0,0,0],[1037933,1,1,1],[1038692,1,1,1],[1038693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="necrolyte_death_seeker" && r.cast===1146 && r.actor===0);
   const expected={"key":"necrolyte_death_seeker","item":false,"actor":0,"point":[22938,13658],"aim":[22837,13567],"origin":[22938,13658],"at":1037933,"cast":1146,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22939,13658]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
