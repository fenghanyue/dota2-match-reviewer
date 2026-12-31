// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165769863':[
  ['jakiro_dual_breath','areas',{"at":123667,"views":[[123666,0,0,0],[123667,1,1,0],[124299,2,2,0],[124300,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="jakiro_dual_breath" && r.cast===50 && r.owner===0);
   const expected={"key":"jakiro_dual_breath","actor":4,"cast":50,"owner":0,"from":123633,"point":[10912.926,21124.562],"axis":[11738,21331],"radius":150,"normal":667,"warning":false,"remaining":633};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:151}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_ice_path','areas',{"at":755700,"views":[[755699,0,0,0],[755700,1,1,0],[758899,1,1,0],[758900,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="jakiro_ice_path" && r.cast===529 && r.owner===0);
   const expected={"key":"jakiro_ice_path","actor":4,"cast":529,"owner":0,"from":755700,"point":[22447.748,11987.789],"axis":[22414,13063],"radius":150,"normal":3200,"warning":true,"remaining":3200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:151}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_ice_path','badges',{"at":1970500,"views":[[1970499,0,0,0],[1970500,1,1,1],[1972199,1,1,1],[1972200,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_jakiro_ice_path_stun");
   const status=statuses[5].find(s=>s.skill==="jakiro_ice_path" && s.kind==="modifier_jakiro_ice_path_stun" && s.from===1970.5);
   assert.ok(status);
   const interval={"from":1970.5,"end":1972.2,"target":5,"expectedEnd":1972.1800001,"kind":"modifier_jakiro_ice_path_stun","skill":"jakiro_ice_path","mask":15,"flags":0,"removed":1972.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_jakiro_ice_path_stun","skill":"jakiro_ice_path","rank":1,"benefit":false,"detail":"jakiro-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_liquid_fire','badges',{"at":54167,"views":[[54166,0,0,0],[54167,1,1,1],[59166,1,1,1],[59167,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_jakiro_liquid_fire_burn");
   const status=statuses[5].find(s=>s.skill==="jakiro_liquid_fire" && s.kind==="modifier_jakiro_liquid_fire_burn" && s.from===54.167);
   assert.ok(status);
   const interval={"from":54.167,"end":59.167,"target":5,"expectedEnd":59.167,"kind":"modifier_jakiro_liquid_fire_burn","skill":"jakiro_liquid_fire","mask":15,"flags":0,"removed":59.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_jakiro_liquid_fire_burn","skill":"jakiro_liquid_fire","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_liquid_ice','badges',{"at":2804567,"views":[[2804566,0,0,0],[2804567,1,1,1],[2809566,1,1,1],[2809567,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_jakiro_liquid_ice_debuff");
   const status=statuses[6].find(s=>s.skill==="jakiro_liquid_ice" && s.kind==="modifier_jakiro_liquid_ice_debuff" && s.from===2804.567);
   assert.ok(status);
   const interval={"from":2804.567,"end":2809.567,"target":6,"expectedEnd":2809.567,"kind":"modifier_jakiro_liquid_ice_debuff","skill":"jakiro_liquid_ice","mask":15,"flags":0,"removed":2809.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_jakiro_liquid_ice_debuff","skill":"jakiro_liquid_ice","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_macropyre','areas',{"at":747600,"views":[[747599,0,0,0],[747600,1,1,0],[757599,1,1,0],[757600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="jakiro_macropyre" && r.cast===517 && r.owner===0);
   const expected={"key":"jakiro_macropyre","actor":4,"cast":517,"owner":0,"from":747600,"point":[22689.754,12414.792],"axis":[22979,13941],"radius":250,"normal":10000,"warning":false,"remaining":10000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_macropyre','badges',{"at":1241033,"views":[[1241032,0,0,0],[1241033,1,1,1],[1244532,1,0,1],[1244533,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_jakiro_macropyre_burn");
   const status=statuses[5].find(s=>s.skill==="jakiro_macropyre" && s.kind==="modifier_jakiro_macropyre_burn" && s.from===1241.033);
   assert.ok(status);
   const interval={"from":1241.033,"end":1244.533,"target":5,"expectedEnd":1242.033,"kind":"modifier_jakiro_macropyre_burn","skill":"jakiro_macropyre","mask":15,"flags":0,"removed":1244.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_jakiro_macropyre_burn","skill":"jakiro_macropyre","rank":5,"benefit":false,"detail":"jakiro-burn"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_dual_breath','casts',{"at":123633,"views":[[123632,0,0,0],[123633,1,1,1],[124392,1,1,1],[124393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="jakiro_dual_breath" && r.cast===50 && r.actor===4);
   const expected={"key":"jakiro_dual_breath","item":false,"actor":4,"point":[10913,21125],"aim":[11428,21253],"origin":[10913,21125],"at":123633,"cast":50,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10914,21125]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_ice_path','casts',{"at":755700,"views":[[755699,0,0,0],[755700,1,1,1],[756459,1,1,1],[756460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="jakiro_ice_path" && r.cast===529 && r.actor===4);
   const expected={"key":"jakiro_ice_path","item":false,"actor":4,"point":[22449,11964],"aim":null,"origin":[22449,11964],"at":755700,"cast":529,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22450,11964]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['jakiro_macropyre','casts',{"at":747600,"views":[[747599,0,0,0],[747600,1,1,1],[748359,1,1,1],[748360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="jakiro_macropyre" && r.cast===517 && r.actor===4);
   const expected={"key":"jakiro_macropyre","item":false,"actor":4,"point":[22672,12320],"aim":null,"origin":[22672,12320],"at":747600,"cast":517,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22673,12320]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
