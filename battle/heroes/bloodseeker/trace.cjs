// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['bloodseeker_blood_bath','areas',{"at":36500,"views":[[36499,0,0,0],[36500,1,1,1],[39132,1,1,1],[39133,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="bloodseeker_blood_bath" && r.cast===11 && r.owner===15730441);
   const expected={"key":"bloodseeker_blood_bath","actor":8,"cast":11,"owner":15730441,"point":[10349.781,21405.844],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":2600,"from":36500};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bloodseeker_blood_bath','badges',{"at":3122834,"views":[[3122833,0,0,0],[3122834,1,1,1],[3128833,1,0,1],[3128834,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_silence");
   const status=statuses[0].find(s=>s.skill==="bloodseeker_blood_bath" && s.kind==="modifier_silence" && s.from===3122.834);
   assert.ok(status);
   const interval={"from":3122.834,"end":3128.834,"target":0,"expectedEnd":3128.834,"kind":"modifier_silence","skill":"bloodseeker_blood_bath","mask":15,"flags":4,"removed":3128.834};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_silence","skill":"bloodseeker_blood_bath","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bloodseeker_bloodrage','badges',{"at":281667,"views":[[281666,0,0,0],[281667,1,1,1],[289666,1,1,1],[289667,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_bloodseeker_bloodrage");
   const status=statuses[8].find(s=>s.skill==="bloodseeker_bloodrage" && s.kind==="modifier_bloodseeker_bloodrage" && s.from===281.667);
   assert.ok(status);
   const interval={"from":281.667,"end":289.667,"target":8,"expectedEnd":289.667,"kind":"modifier_bloodseeker_bloodrage","skill":"bloodseeker_bloodrage","mask":15,"flags":0,"removed":289.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bloodseeker_bloodrage","skill":"bloodseeker_bloodrage","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bloodseeker_rupture','badges',{"at":799767,"views":[[799766,0,0,0],[799767,1,1,1],[805766,1,1,1],[805767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bloodseeker_rupture");
   const status=statuses[0].find(s=>s.skill==="bloodseeker_rupture" && s.kind==="modifier_bloodseeker_rupture" && s.from===799.767);
   assert.ok(status);
   const interval={"from":799.767,"end":805.767,"target":0,"expectedEnd":806.767,"kind":"modifier_bloodseeker_rupture","skill":"bloodseeker_rupture","mask":15,"flags":0,"removed":805.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bloodseeker_rupture","skill":"bloodseeker_rupture","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bloodseeker_thirst','badges',{"at":97900,"views":[[97899,0,0,0],[97900,1,1,1],[103166,1,1,1],[103167,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bloodseeker_thirst_vision");
   const status=statuses[0].find(s=>s.skill==="bloodseeker_thirst" && s.kind==="modifier_bloodseeker_thirst_vision" && s.from===97.9);
   assert.ok(status);
   const interval={"from":97.9,"end":103.167,"target":0,"expectedEnd":null,"kind":"modifier_bloodseeker_thirst_vision","skill":"bloodseeker_thirst","mask":15,"flags":0,"removed":103.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bloodseeker_thirst_vision","skill":"bloodseeker_thirst","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bloodseeker_blood_bath','casts',{"at":36500,"views":[[36499,0,0,0],[36500,1,1,1],[37259,1,1,1],[37260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bloodseeker_blood_bath" && r.cast===11 && r.actor===8);
   const expected={"key":"bloodseeker_blood_bath","item":false,"actor":8,"point":[10634,21852.5],"aim":null,"origin":[10639,21852],"at":36500,"cast":11,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10640,21852]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bloodseeker_blood_bath','hits',{"at":202167,"views":[[202166,0,0,0],[202167,1,1,1],[202526,1,1,1],[202527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bloodseeker_blood_bath" && r.at===202167 && r.actor===8 && r.target===2);
   const expected={"key":"bloodseeker_blood_bath","actor":8,"at":202167,"target":2,"point":[9822,18607],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9823,18607]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
