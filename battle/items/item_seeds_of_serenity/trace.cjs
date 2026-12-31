// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_seeds_of_serenity','casts',{"at":918800,"views":[[918799,0,0,0],[918800,1,1,0],[920249,1,1,0],[920250,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_seeds_of_serenity" && r.cast===771 && r.actor===4);
   const expected={"key":"item_seeds_of_serenity","item":true,"actor":4,"point":[11057,14904],"aim":null,"origin":[11057,14904],"at":918800,"cast":771,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11058,14904]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_seeds_of_serenity','areas',{"at":737867,"views":[[737832,0,0,0],[737833,1,0,1],[737867,1,0,1],[745866,1,0,1],[745867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_seeds_of_serenity" && r.cast===677 && r.owner===15894610);
   const expected={"key":"item_seeds_of_serenity","actor":9,"cast":677,"owner":15894610,"point":[18523,18419.344],"radius":400,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0.034,"normal":8000,"from":737833};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_seeds_of_serenity','badges',{"at":746332,"views":[[737832,0,0,0],[737833,0,0,0],[746332,1,0,1],[746333,0,0,0]],"slot":9},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(9)||[]).filter(r=>r.key==="modifier_item_seeds_of_serenity_active");
   const status=statuses[9].find(s=>s.skill==="item_seeds_of_serenity" && s.kind==="modifier_item_seeds_of_serenity_active" && s.from===737.833 && s.auraSerial===21756);
   assert.ok(status);
   const interval={"from":737.833,"end":746.333,"target":9,"expectedEnd":738.333,"kind":"modifier_item_seeds_of_serenity_active","skill":"item_seeds_of_serenity","mask":10,"flags":8,"removed":746.333,"auraSerial":21756};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_seeds_of_serenity_active","skill":"item_seeds_of_serenity","rank":5,"benefit":null};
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
