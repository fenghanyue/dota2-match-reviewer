// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399965':[
  ['centaur_hoof_stomp','areas',{"at":113067,"views":[[113066,1,1,1],[113067,1,1,1],[113341,1,1,1],[113342,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="centaur_hoof_stomp" && r.cast===57 && r.owner===14812645);
   const expected={"key":"centaur_hoof_stomp","actor":5,"cast":57,"owner":14812645,"point":[11646.3125,21323.125],"radius":325,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:326}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['centaur_hoof_stomp','badges',{"at":931067,"views":[[931066,0,0,0],[931067,1,1,1],[932666,1,1,1],[932667,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="centaur_hoof_stomp" && s.kind==="modifier_stunned" && s.from===931.067);
   assert.ok(status);
   const interval={"from":931.067,"end":932.667,"target":0,"expectedEnd":932.667,"kind":"modifier_stunned","skill":"centaur_hoof_stomp","mask":15,"flags":1,"removed":932.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"centaur_hoof_stomp","rank":1,"benefit":false,"detail":"centaur-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['centaur_hoof_stomp','casts',{"at":112567,"views":[[112566,0,0,0],[112567,1,1,1],[113326,1,1,1],[113327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="centaur_hoof_stomp" && r.cast===57 && r.actor===5);
   const expected={"key":"centaur_hoof_stomp","item":false,"actor":5,"point":[11513.134328358208,21402.671641791047],"aim":null,"origin":[11504,21408],"at":112567,"cast":57,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11505,21408]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['centaur_hoof_stomp','hits',{"at":113067,"views":[[113066,0,0,0],[113067,1,1,1],[113426,1,1,1],[113427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="centaur_hoof_stomp" && r.at===113067 && r.actor===5 && r.target===1);
   const expected={"key":"centaur_hoof_stomp","actor":5,"at":113067,"target":1,"point":[11806,21401],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11807,21401]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['centaur_stampede','casts',{"at":605000,"views":[[604999,0,0,0],[605000,1,1,1],[605759,1,1,1],[605760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="centaur_stampede" && r.cast===527 && r.actor===5);
   const expected={"key":"centaur_stampede","item":false,"actor":5,"point":[12099,21576],"aim":null,"origin":[12099,21576],"at":605000,"cast":527,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12100,21576]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['centaur_stampede','hits',{"at":1298833,"views":[[1298832,0,0,0],[1298833,1,1,1],[1299192,1,1,1],[1299193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="centaur_stampede" && r.at===1298833 && r.actor===5 && r.target===2);
   const expected={"key":"centaur_stampede","actor":5,"at":1298833,"target":2,"point":[18863,8188],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18864,8188]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['centaur_work_horse','casts',{"at":1976934,"views":[[1976933,0,0,0],[1976934,1,1,1],[1977693,1,1,1],[1977694,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="centaur_work_horse" && r.cast===2337 && r.actor===5);
   const expected={"key":"centaur_work_horse","item":false,"actor":5,"point":[10194.977443609023,11513.278195488721],"aim":null,"origin":[10195,11513],"at":1976934,"cast":2337,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10196,11513]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
