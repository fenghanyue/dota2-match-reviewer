// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['batrider_flamebreak','areas',{"at":141467,"views":[[141466,0,0,0],[141467,1,0,1],[141741,1,0,1],[141742,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="batrider_flamebreak" && r.cast===79 && r.owner===0);
   const expected={"key":"batrider_flamebreak","actor":6,"cast":79,"owner":0,"point":[22297.156,11334.662],"radius":400,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_flamebreak','flights',{"at":141300,"views":[[141132,0,0,0],[141133,1,0,1],[141300,1,0,1],[141466,1,0,1],[141467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="batrider_flamebreak" && r.cast===79 && r.handle===779);
   const expected={"key":"batrider_flamebreak","actor":6,"target":-1,"attack":false,"head":[22412.75540141,11604.5096985],"tail":[22524.547,11865.473],"cast":79,"handle":779,"from":141133,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:780}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_flamebreak','moves',{"at":141867,"views":[[141466,0,0,0],[141467,1,1,1],[141866,1,1,1],[141867,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="batrider_flamebreak" && r.cast===79 && r.actor===4);
   const expected={"key":"batrider_flamebreak","cast":79,"origin":[22259,11429],"dest":[22213,11675],"actor":4,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[22260,11429]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_flaming_lasso','badges',{"at":1809400,"views":[[1809399,0,0,0],[1809400,1,1,1],[1810866,1,1,1],[1810867,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_batrider_flaming_lasso");
   const status=statuses[0].find(s=>s.skill==="batrider_flaming_lasso" && s.kind==="modifier_batrider_flaming_lasso" && s.from===1809.4);
   assert.ok(status);
   const interval={"from":1809.4,"end":1810.867,"target":0,"expectedEnd":1812.65,"kind":"modifier_batrider_flaming_lasso","skill":"batrider_flaming_lasso","mask":15,"flags":0,"removed":1810.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_batrider_flaming_lasso","skill":"batrider_flaming_lasso","rank":1,"benefit":false,"detail":"bat-lasso"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_sticky_napalm','areas',{"at":267,"views":[[266,0,0,0],[267,1,0,1],[541,1,0,1],[542,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="batrider_sticky_napalm" && r.cast===0 && r.owner===0);
   const expected={"key":"batrider_sticky_napalm","actor":6,"cast":0,"owner":0,"point":[17530.371,15106.067],"radius":375,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:376}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_sticky_napalm','badges',{"at":267,"views":[[266,1,1,1],[267,1,1,1],[5332,1,1,1],[5333,1,1,1]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_batrider_sticky_napalm");
   const status=statuses[0].find(s=>s.skill==="batrider_sticky_napalm" && s.kind==="modifier_batrider_sticky_napalm" && s.from===0.267);
   assert.ok(status);
   const interval={"from":0.267,"end":5.333,"target":0,"expectedEnd":7.267,"kind":"modifier_batrider_sticky_napalm","skill":"batrider_sticky_napalm","mask":15,"flags":0,"removed":5.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_batrider_sticky_napalm","skill":"batrider_sticky_napalm","rank":5,"benefit":false,"detail":"bat-oil","count":2};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_firefly','casts',{"at":307933,"views":[[307932,0,0,0],[307933,1,1,1],[308692,1,1,1],[308693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="batrider_firefly" && r.cast===227 && r.actor===6);
   const expected={"key":"batrider_firefly","item":false,"actor":6,"point":[22227,12792],"aim":null,"origin":[22227,12792],"at":307933,"cast":227,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22228,12792]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_flamebreak','casts',{"at":141133,"views":[[141132,0,0,0],[141133,1,1,1],[141892,1,1,1],[141893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="batrider_flamebreak" && r.cast===79 && r.actor===6);
   const expected={"key":"batrider_flamebreak","item":false,"actor":6,"point":[22539,11899],"aim":null,"origin":[22539,11899],"at":141133,"cast":79,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22540,11899]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_flaming_lasso','casts',{"at":828000,"views":[[827999,0,0,0],[828000,1,1,1],[828759,1,1,1],[828760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="batrider_flaming_lasso" && r.cast===809 && r.actor===6);
   const expected={"key":"batrider_flaming_lasso","item":false,"actor":6,"point":[22178,12004],"aim":null,"origin":[22178,12004],"at":828000,"cast":809,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22179,12004]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['batrider_sticky_napalm','casts',{"at":233,"views":[[232,0,0,0],[233,1,1,1],[992,1,1,1],[993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="batrider_sticky_napalm" && r.cast===0 && r.actor===6);
   const expected={"key":"batrider_sticky_napalm","item":false,"actor":6,"point":[17848,15182],"aim":null,"origin":[17848,15182],"at":233,"cast":0,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17849,15182]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
