// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_mekansm','casts',{"at":1658467,"views":[[1658466,0,0,0],[1658467,1,1,0],[1659916,1,1,0],[1659917,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_mekansm" && r.cast===5265 && r.actor===4);
   const expected={"key":"item_mekansm","item":true,"actor":4,"point":[20740,10287],"aim":null,"origin":[20729,10307],"at":1658467,"cast":5265,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20730,10307]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249957':[
  ['item_mekansm','areas',{"at":4095867,"views":[[4095866,0,0,0],[4095867,1,1,1],[4096299,1,1,1],[4096300,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_mekansm" && r.cast===4156 && r.owner===13091633);
   const expected={"key":"item_mekansm","actor":4,"cast":4156,"owner":13091633,"point":[19262.062,18722.406],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":49000,"from":4095867};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_mekansm','badges',{"at":2221667,"views":[[2221666,0,0,0],[2221667,1,0,1],[2290499,1,0,1],[2290500,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_item_mekansm_aura");
   const status=statuses[6].find(s=>s.skill==="item_mekansm" && s.kind==="modifier_item_mekansm_aura" && s.from===2221.667 && s.auraSerial===98734);
   assert.ok(status);
   const interval={"from":2221.667,"end":2290.5,"target":6,"expectedEnd":2222.167,"kind":"modifier_item_mekansm_aura","skill":"item_mekansm","mask":10,"flags":8,"removed":2290.5,"auraSerial":98734};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_mekansm_aura","skill":"item_mekansm","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
