// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166799960':[
  ['lycan_howl','casts',{"at":287933,"views":[[287932,0,0,0],[287933,1,1,1],[288692,1,1,1],[288693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lycan_howl" && r.cast===204 && r.actor===1);
   const expected={"key":"lycan_howl","item":false,"actor":1,"point":[11318,22682],"aim":null,"origin":[11318,22682],"at":287933,"cast":204,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11319,22682]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lycan_shapeshift','casts',{"at":509033,"views":[[509032,0,0,0],[509033,1,1,1],[509792,1,1,1],[509793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lycan_shapeshift" && r.cast===402 && r.actor===1);
   const expected={"key":"lycan_shapeshift","item":false,"actor":1,"point":[13499,22544],"aim":null,"origin":[13499,22544],"at":509033,"cast":402,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13500,22544]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lycan_summon_wolves','casts',{"at":14533,"views":[[14532,0,0,0],[14533,1,1,0],[15292,1,1,0],[15293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lycan_summon_wolves" && r.cast===2 && r.actor===1);
   const expected={"key":"lycan_summon_wolves","item":false,"actor":1,"point":[11065,19240],"aim":null,"origin":[11065,19240],"at":14533,"cast":2,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11066,19240]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['lycan_feral_impulse','badges',{"at":79667,"views":[[79666,0,0,0],[79667,1,1,1],[174999,1,1,1],[175000,1,1,1]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_lycan_feral_impulse");
   const status=statuses[3].find(s=>s.skill==="lycan_feral_impulse" && s.kind==="modifier_lycan_feral_impulse" && s.from===79.667 && s.auraSerial===7377);
   assert.ok(status);
   const interval={"from":79.667,"end":175,"target":3,"expectedEnd":80.167,"kind":"modifier_lycan_feral_impulse","skill":"lycan_feral_impulse","mask":15,"flags":8,"removed":175,"auraSerial":7377};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lycan_feral_impulse","skill":"lycan_feral_impulse","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lycan_summon_wolves','areas',{"at":37200,"views":[[37199,0,0,0],[37200,1,1,0],[84399,1,1,0],[84400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lycan_summon_wolves" && r.cast===5 && r.owner===16058114);
   const expected={"key":"lycan_summon_wolves","unit":true,"unitKey":"npc_dota_lycan_wolf1","owner":16058114,"radius":0,"point":[9909.25,20393.406],"actor":3,"cast":5,"from":37200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
