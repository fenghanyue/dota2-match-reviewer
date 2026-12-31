// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['invoker_chaos_meteor','areas',{"at":374333,"views":[[374332,0,0,0],[374333,1,1,0],[375666,1,1,0],[375667,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="invoker_chaos_meteor" && r.cast===331 && r.owner===0);
   const expected={"key":"invoker_chaos_meteor","actor":0,"cast":331,"owner":0,"point":[17304.162,17084.092],"radius":275,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":0,"from":374333};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:276}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_emp','areas',{"at":1838733,"views":[[1838732,0,0,0],[1838733,1,1,0],[1841599,1,1,0],[1841600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="invoker_emp" && r.cast===2726 && r.owner===0);
   const expected={"key":"invoker_emp","actor":0,"cast":2726,"owner":0,"point":[15868.304,19361.383],"radius":675,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0.033,"normal":0,"from":1838700};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:676}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_forge_spirit','areas',{"at":77167,"views":[[77166,0,0,0],[77167,1,1,0],[101199,1,1,0],[101200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="invoker_forge_spirit" && r.cast===55 && r.owner===16091177);
   const expected={"key":"invoker_forge_spirit","actor":0,"cast":55,"owner":16091177,"point":[15385.75,14901.406],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_invoker_forged_spirit","axis":null,"phase":0,"normal":24000,"from":77167};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_ice_wall','areas',{"at":467333,"views":[[467332,0,0,0],[467333,1,1,0],[472332,1,1,0],[472333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="invoker_ice_wall" && r.cast===447 && r.owner===0);
   const expected={"key":"invoker_ice_wall","actor":0,"cast":447,"owner":0,"point":[14721.85,11719.719],"radius":105,"warning":false,"shape":2,"unit":false,"unitKey":null,"axis":[15060,12871],"phase":0,"normal":0,"from":467333};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:106}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_sun_strike','areas',{"at":7933,"views":[[7932,0,0,0],[7933,1,1,1],[9666,1,1,1],[9667,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="invoker_sun_strike" && r.cast===5 && r.owner===12175094);
   const expected={"key":"invoker_sun_strike","actor":0,"cast":5,"owner":12175094,"point":[14308.094,16530.031],"radius":0,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":1700,"from":7933};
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
