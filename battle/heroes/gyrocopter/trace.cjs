// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['gyrocopter_afterburner','innates',{"at":44200,"views":[[44199,1,0,1],[44200,1,0,1],[49199,1,0,1],[49200,1,0,1]],"slot":9},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(9,ms/1000,side).filter(r=>r.key==="gyrocopter_afterburner");
   const expected={"key":"gyrocopter_afterburner"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":386,"at":44.2,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_call_down','areas',{"at":601933,"views":[[601932,0,0,0],[601933,1,0,1],[604412,1,0,1],[604413,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="gyrocopter_call_down" && r.cast===562 && r.owner===15419489);
   const expected={"key":"gyrocopter_call_down","actor":9,"cast":562,"owner":15419489,"point":[22782.86,13160.592],"radius":425,"warning":true,"shape":1,"unit":false,"unitKey":null,"axis":null,"phase":-2,"normal":0,"from":601933};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:426}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_homing_missile','badges',{"at":782167,"views":[[782166,0,0,0],[782167,1,0,1],[784666,1,0,1],[784667,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[1].find(s=>s.skill==="gyrocopter_homing_missile" && s.kind==="modifier_stunned" && s.from===782.167);
   assert.ok(status);
   const interval={"from":782.167,"end":784.667,"target":1,"expectedEnd":784.667,"kind":"modifier_stunned","skill":"gyrocopter_homing_missile","mask":15,"flags":0,"removed":784.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"gyrocopter_homing_missile","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_call_down','casts',{"at":601900,"views":[[601899,0,0,0],[601900,1,1,1],[602659,1,1,1],[602660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="gyrocopter_call_down" && r.cast===562 && r.actor===9);
   const expected={"key":"gyrocopter_call_down","item":false,"actor":9,"point":[22819,12534],"aim":null,"origin":[22819,12534],"at":601900,"cast":562,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22820,12534]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_call_down','hits',{"at":603933,"views":[[603932,0,0,0],[603933,1,1,1],[604292,1,1,1],[604293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="gyrocopter_call_down" && r.at===603933 && r.actor===9 && r.target===4);
   const expected={"key":"gyrocopter_call_down","actor":9,"at":603933,"target":4,"point":[22473,13081],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22474,13081]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_flak_cannon','casts',{"at":1293067,"views":[[1293066,0,0,0],[1293067,1,1,1],[1293826,1,1,1],[1293827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="gyrocopter_flak_cannon" && r.cast===1560 && r.actor===9);
   const expected={"key":"gyrocopter_flak_cannon","item":false,"actor":9,"point":[22296,11564],"aim":null,"origin":[22296,11564],"at":1293067,"cast":1560,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22297,11564]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_homing_missile','casts',{"at":218833,"views":[[218832,0,0,0],[218833,1,0,1],[219592,1,0,1],[219593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="gyrocopter_homing_missile" && r.cast===153 && r.actor===9);
   const expected={"key":"gyrocopter_homing_missile","item":false,"actor":9,"point":[16185,14817],"aim":null,"origin":[16185,14817],"at":218833,"cast":153,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16186,14817]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_homing_missile','hits',{"at":223533,"views":[[223532,0,0,0],[223533,1,1,1],[223892,1,1,1],[223893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="gyrocopter_homing_missile" && r.at===223533 && r.actor===9 && r.target===3);
   const expected={"key":"gyrocopter_homing_missile","actor":9,"at":223533,"target":3,"point":[15219,15563],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15220,15563]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
