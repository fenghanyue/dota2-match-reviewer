// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522899':[
  ['snapfire_firesnap_cookie','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="snapfire_firesnap_cookie" && r.cast===55 && r.owner===0);
   const expected={"key":"snapfire_firesnap_cookie","actor":7,"cast":55,"owner":0,"point":[21253.627,10839.032],"radius":300,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(99200);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   const views=[[99199,0,0,0],[99200,1,0,1],[99474,1,0,1],[99475,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['snapfire_firesnap_cookie','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[1].find(s=>s.skill==="snapfire_firesnap_cookie" && s.kind==="modifier_stunned" && s.from===180.167);
   assert.ok(status);
   const interval={"from":180.167,"end":181.167,"target":1,"expectedEnd":181.167,"kind":"modifier_stunned","skill":"snapfire_firesnap_cookie","mask":15,"flags":0,"removed":181.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"snapfire_firesnap_cookie","rank":1,"benefit":false,"detail":"snap-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(180167);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[180166,0,0,0],[180167,1,1,1],[181166,1,1,1],[181167,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['snapfire_firesnap_cookie','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="snapfire_firesnap_cookie" && r.cast===857 && r.handle===1073747338);
   const expected={"key":"snapfire_firesnap_cookie","actor":7,"target":6,"attack":false,"head":[15416.007518796992,19207.9022556391],"tail":[15598,19324.882352941175],"cast":857,"handle":1073747338,"from":893933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(894133);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073747339}),assert.AssertionError);
   const views=[[893932,0,0,0],[893933,1,0,1],[894133,1,0,1],[894332,1,0,1],[894333,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['snapfire_firesnap_cookie','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="snapfire_firesnap_cookie" && r.cast===55 && r.actor===7);
   const expected={"key":"snapfire_firesnap_cookie","cast":55,"origin":[21205,11275],"dest":[21254,10839],"actor":7,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(99200);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[21206,11275]}),assert.AssertionError);
   const views=[[98732,0,0,0],[98733,1,0,1],[99199,1,0,1],[99200,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['snapfire_mortimer_kisses','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="snapfire_mortimer_kisses" && r.cast===1297 && r.owner===0);
   const expected={"key":"snapfire_mortimer_kisses","actor":7,"cast":1297,"owner":0,"point":[17913.832,16400.66],"radius":275,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":3500,"from":1252467};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(1252467);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:276}),assert.AssertionError);
   const views=[[1252466,0,0,0],[1252467,1,0,1],[1255932,6,0,6],[1255933,5,0,5]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['snapfire_mortimer_kisses','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="snapfire_mortimer_kisses" && r.cast===1297);
   const expected={"key":"snapfire_mortimer_kisses","actor":7,"cast":1297,"dest":null,"elapsed":2700,"normal":5500,"remaining":2800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(1253933);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:2701}),assert.AssertionError);
   const views=[[1251232,0,0,0],[1251233,1,0,1],[1253933,1,0,1],[1256632,1,0,1],[1256633,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['snapfire_mortimer_kisses','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="snapfire_mortimer_kisses" && r.cast===1297 && r.handle===9974);
   const expected={"key":"snapfire_mortimer_kisses","actor":7,"target":-1,"attack":false,"head":[18368.60064,16996.3893],"tail":[18541.560384,17222.95998],"cast":1297,"handle":9974,"from":1251267,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(1251867);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:9975}),assert.AssertionError);
   const views=[[1251266,0,0,0],[1251267,1,0,1],[1251867,1,0,1],[1252466,1,0,1],[1252467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['snapfire_scatterblast','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="snapfire_scatterblast" && r.cast===20 && r.handle===121);
   const expected={"key":"snapfire_scatterblast","actor":7,"target":-1,"attack":false,"head":[21211.020272,10869.04492],"tail":[21192.184,11168.453],"cone":[21192.184,11168.453,250,306.250001097545],"cast":20,"handle":121,"from":45867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(45967);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:122}),assert.AssertionError);
   const views=[[45866,0,0,0],[45867,1,0,1],[45967,1,0,1],[46066,1,0,1],[46067,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
