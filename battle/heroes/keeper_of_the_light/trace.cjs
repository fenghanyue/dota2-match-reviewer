// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399965':[
  ['keeper_of_the_light_blinding_light','areas',{"at":170300,"views":[[170299,0,0,0],[170300,1,1,1],[170574,1,1,1],[170575,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="keeper_of_the_light_blinding_light" && r.cast===108 && r.owner===0);
   const expected={"key":"keeper_of_the_light_blinding_light","actor":4,"cast":108,"owner":0,"point":[10445.627,21453.494],"radius":425,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:426}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_blinding_light','moves',{"at":170933,"views":[[170299,0,0,0],[170300,1,1,1],[170932,1,1,1],[170933,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="keeper_of_the_light_blinding_light" && r.cast===108 && r.actor===5);
   const expected={"key":"keeper_of_the_light_blinding_light","cast":108,"origin":[10561,21637],"dest":[10671,21823],"actor":5,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[10562,21637]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_illuminate','channels',{"at":34967,"views":[[33466,0,0,0],[33467,1,1,0],[34967,1,1,0],[36466,1,1,0],[36467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="keeper_of_the_light_illuminate" && r.cast===10);
   const expected={"key":"keeper_of_the_light_illuminate","actor":4,"cast":10,"point":[10728,20583],"direction":[10394,21497],"elapsed":1500,"normal":3000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1501}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_illuminate','flights',{"at":37300,"views":[[36466,0,0,0],[36467,1,1,0],[37300,1,1,0],[38132,1,1,0],[38133,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="keeper_of_the_light_illuminate" && r.cast===10 && r.handle===173);
   const expected={"key":"keeper_of_the_light_illuminate","actor":4,"target":-1,"attack":false,"head":[10471.0420694,21287.043367000002],"tail":[10545.1320374,21084.147607000003],"cast":10,"handle":173,"from":36467,"targetHandle":0,"width":400,"origin":[10728.196,20582.826]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:174}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_radiant_bind','badges',{"at":601633,"views":[[601632,0,0,0],[601633,1,1,1],[607632,1,1,0],[607633,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_keeper_of_the_light_radiant_bind");
   const status=statuses[5].find(s=>s.skill==="keeper_of_the_light_radiant_bind" && s.kind==="modifier_keeper_of_the_light_radiant_bind" && s.from===601.633);
   assert.ok(status);
   const interval={"from":601.633,"end":607.633,"target":5,"expectedEnd":607.633,"kind":"modifier_keeper_of_the_light_radiant_bind","skill":"keeper_of_the_light_radiant_bind","mask":15,"flags":0,"removed":607.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_keeper_of_the_light_radiant_bind","skill":"keeper_of_the_light_radiant_bind","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_blinding_light','casts',{"at":170300,"views":[[170299,0,0,0],[170300,1,1,1],[171059,1,1,1],[171060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="keeper_of_the_light_blinding_light" && r.cast===108 && r.actor===4);
   const expected={"key":"keeper_of_the_light_blinding_light","item":false,"actor":4,"point":[10322,20978],"aim":null,"origin":[10322,20978],"at":170300,"cast":108,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10323,20978]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_blinding_light','hits',{"at":170300,"views":[[170299,0,0,0],[170300,1,1,1],[170659,1,1,1],[170660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="keeper_of_the_light_blinding_light" && r.at===170300 && r.actor===4 && r.target===5);
   const expected={"key":"keeper_of_the_light_blinding_light","actor":4,"at":170300,"target":5,"point":[10561,21637],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10562,21637]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_illuminate','casts',{"at":33467,"views":[[33466,0,0,0],[33467,1,1,0],[34226,1,1,0],[34227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="keeper_of_the_light_illuminate" && r.cast===10 && r.actor===4);
   const expected={"key":"keeper_of_the_light_illuminate","item":false,"actor":4,"point":[10728,20583],"aim":null,"origin":[10728,20583],"at":33467,"cast":10,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10729,20583]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
