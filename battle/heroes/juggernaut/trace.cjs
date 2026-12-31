// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['juggernaut_blade_fury','badges',{"at":47233,"views":[[47232,0,0,0],[47233,1,1,1],[52232,1,1,1],[52233,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_juggernaut_blade_fury");
   const status=statuses[2].find(s=>s.skill==="juggernaut_blade_fury" && s.kind==="modifier_juggernaut_blade_fury" && s.from===47.233);
   assert.ok(status);
   const interval={"from":47.233,"end":52.233,"target":2,"expectedEnd":52.233,"kind":"modifier_juggernaut_blade_fury","skill":"juggernaut_blade_fury","mask":15,"flags":0,"removed":52.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_juggernaut_blade_fury","skill":"juggernaut_blade_fury","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['juggernaut_bladeform','badges',{"at":46600,"views":[[46599,0,0,0],[46600,1,1,1],[48599,1,1,1],[48600,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_juggernaut_bladeform_linger");
   const status=statuses[2].find(s=>s.skill==="juggernaut_bladeform" && s.kind==="modifier_juggernaut_bladeform_linger" && s.from===46.6);
   assert.ok(status);
   const interval={"from":46.6,"end":48.6,"target":2,"expectedEnd":48.6,"kind":"modifier_juggernaut_bladeform_linger","skill":"juggernaut_bladeform","mask":15,"flags":0,"removed":48.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_juggernaut_bladeform_linger","skill":"juggernaut_bladeform","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['juggernaut_healing_ward','areas',{"at":371867,"views":[[371866,0,0,0],[371867,1,1,1],[381332,1,1,1],[381333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="juggernaut_healing_ward" && r.cast===329 && r.owner===8718737);
   const expected={"key":"juggernaut_healing_ward","actor":2,"cast":329,"owner":8718737,"point":[21754.25,11342.906],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_juggernaut_healing_ward","axis":null,"phase":0,"normal":18000,"from":371867};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['juggernaut_healing_ward','badges',{"at":1845667,"views":[[1845666,0,0,0],[1845667,1,1,1],[1854132,0,0,0],[1854133,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_juggernaut_healing_ward_heal");
   const status=statuses[0].find(s=>s.skill==="juggernaut_healing_ward" && s.kind==="modifier_juggernaut_healing_ward_heal" && s.from===1845.667 && s.auraSerial===107794);
   assert.ok(status);
   const interval={"from":1845.667,"end":1854.133,"target":0,"expectedEnd":1848.167,"kind":"modifier_juggernaut_healing_ward_heal","skill":"juggernaut_healing_ward","mask":15,"flags":8,"removed":1854.133,"auraSerial":107794};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_juggernaut_healing_ward_heal","skill":"juggernaut_healing_ward","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['juggernaut_omni_slash','badges',{"at":503933,"views":[[503932,0,0,0],[503933,1,1,1],[506932,1,1,1],[506933,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_juggernaut_omnislash");
   const status=statuses[2].find(s=>s.skill==="juggernaut_omni_slash" && s.kind==="modifier_juggernaut_omnislash" && s.from===503.933);
   assert.ok(status);
   const interval={"from":503.933,"end":506.933,"target":2,"expectedEnd":506.933,"kind":"modifier_juggernaut_omnislash","skill":"juggernaut_omni_slash","mask":15,"flags":0,"removed":506.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_juggernaut_omnislash","skill":"juggernaut_omni_slash","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['juggernaut_blade_fury','casts',{"at":47233,"views":[[47232,0,0,0],[47233,1,1,1],[47992,1,1,1],[47993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="juggernaut_blade_fury" && r.cast===27 && r.actor===2);
   const expected={"key":"juggernaut_blade_fury","item":false,"actor":2,"point":[22009,10622],"aim":null,"origin":[22009,10622],"at":47233,"cast":27,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22010,10622]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['juggernaut_blade_fury','hits',{"at":47233,"views":[[47232,0,0,0],[47233,1,1,1],[47592,1,1,1],[47593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="juggernaut_blade_fury" && r.at===47233 && r.actor===2 && r.target===6);
   const expected={"key":"juggernaut_blade_fury","actor":2,"at":47233,"target":6,"point":[22141,10740],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22142,10740]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['juggernaut_healing_ward','casts',{"at":371867,"views":[[371866,0,0,0],[371867,1,1,1],[372626,1,1,1],[372627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="juggernaut_healing_ward" && r.cast===329 && r.actor===2);
   const expected={"key":"juggernaut_healing_ward","item":false,"actor":2,"point":[21962,11299],"aim":null,"origin":[21962,11299],"at":371867,"cast":329,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21963,11299]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
