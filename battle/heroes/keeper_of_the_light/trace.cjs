// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399965':[
  ['keeper_of_the_light_blinding_light','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="keeper_of_the_light_blinding_light" && r.cast===108 && r.owner===0);
   const expected={"key":"keeper_of_the_light_blinding_light","actor":4,"cast":108,"owner":0,"point":[10445.627,21453.494],"radius":425,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(170300);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:426}),assert.AssertionError);
   const views=[[170299,0,0,0],[170300,1,1,1],[170574,1,1,1],[170575,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_blinding_light','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="keeper_of_the_light_blinding_light" && r.cast===108 && r.actor===5);
   const expected={"key":"keeper_of_the_light_blinding_light","cast":108,"origin":[10561,21637],"dest":[10671,21823],"actor":5,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(170933);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[10562,21637]}),assert.AssertionError);
   const views=[[170299,0,0,0],[170300,1,1,1],[170932,1,1,1],[170933,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_illuminate','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="keeper_of_the_light_illuminate" && r.cast===10);
   const expected={"key":"keeper_of_the_light_illuminate","actor":4,"cast":10,"point":[10728,20583],"direction":[10394,21497],"elapsed":1500,"normal":3000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(34967);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1501}),assert.AssertionError);
   const views=[[33466,0,0,0],[33467,1,1,0],[34967,1,1,0],[36466,1,1,0],[36467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_illuminate','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="keeper_of_the_light_illuminate" && r.cast===10 && r.handle===173);
   const expected={"key":"keeper_of_the_light_illuminate","actor":4,"target":-1,"attack":false,"head":[10471.0420694,21287.043367000002],"tail":[10545.1320374,21084.147607000003],"cast":10,"handle":173,"from":36467,"targetHandle":0,"width":400,"origin":[10728.196,20582.826]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(37300);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:174}),assert.AssertionError);
   const views=[[36466,0,0,0],[36467,1,1,0],[37300,1,1,0],[38132,1,1,0],[38133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['keeper_of_the_light_radiant_bind','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_keeper_of_the_light_radiant_bind");
   const status=statuses[5].find(s=>s.skill==="keeper_of_the_light_radiant_bind" && s.kind==="modifier_keeper_of_the_light_radiant_bind" && s.from===601.633);
   assert.ok(status);
   const interval={"from":601.633,"end":607.633,"target":5,"expectedEnd":607.633,"kind":"modifier_keeper_of_the_light_radiant_bind","skill":"keeper_of_the_light_radiant_bind","mask":15,"flags":0,"removed":607.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_keeper_of_the_light_radiant_bind","skill":"keeper_of_the_light_radiant_bind","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(601633);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[601632,0,0,0],[601633,1,1,1],[607632,1,1,0],[607633,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
