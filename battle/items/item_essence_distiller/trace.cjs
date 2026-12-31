// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165841397':[
  ['item_essence_distiller','areas',{"at":1386367,"views":[[1386366,0,0,0],[1386367,1,1,1],[1386499,1,1,1],[1386500,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_essence_distiller" && r.cast===1413 && r.owner===15991531);
   const expected={"key":"item_essence_distiller","actor":4,"cast":1413,"owner":15991531,"point":[11423.281,15964.125],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":15000,"from":1386367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_essence_distiller','badges',{"at":1490367,"views":[[1490366,0,0,0],[1490367,1,1,1],[1498366,1,1,1],[1498367,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_essence_distiller_damage");
   const status=statuses[5].find(s=>s.skill==="item_essence_distiller" && s.kind==="modifier_item_essence_distiller_damage" && s.from===1490.367);
   assert.ok(status);
   const interval={"from":1490.367,"end":1498.367,"target":5,"expectedEnd":1498.367,"kind":"modifier_item_essence_distiller_damage","skill":"item_essence_distiller","mask":15,"flags":0,"removed":1498.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_essence_distiller_damage","skill":"item_essence_distiller","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_essence_distiller','casts',{"at":1386367,"views":[[1386366,0,0,0],[1386367,1,1,1],[1387816,1,1,1],[1387817,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_essence_distiller" && r.cast===1413 && r.actor===4);
   const expected={"key":"item_essence_distiller","item":true,"actor":4,"point":[11223,15147],"aim":null,"origin":[11223,15147],"at":1386367,"cast":1413,"toggle":0,"stat":-1,"charges":3,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11224,15147]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_essence_distiller','hits',{"at":1387367,"views":[[1387366,0,0,0],[1387367,1,1,1],[1387726,1,1,1],[1387727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_essence_distiller" && r.at===1387367 && r.actor===4 && r.target===7);
   const expected={"key":"item_essence_distiller","actor":4,"at":1387367,"target":7,"point":[10355,16550],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10356,16550]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
