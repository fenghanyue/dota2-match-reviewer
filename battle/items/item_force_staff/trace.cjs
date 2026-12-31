// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_force_staff','casts',{"at":957567,"views":[[957566,0,0,0],[957567,1,1,1],[959016,1,1,1],[959017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_force_staff" && r.cast===2805 && r.actor===0);
   const expected={"key":"item_force_staff","item":true,"actor":0,"point":[22375,12393],"aim":[22975,12393],"origin":[22375,12393],"at":957567,"cast":2805,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22376,12393]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_force_staff','badges',{"at":3000434,"views":[[3000433,0,0,0],[3000434,1,1,1],[3000899,1,1,1],[3000900,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_item_forcestaff_active");
   const status=statuses[3].find(s=>s.skill==="item_force_staff" && s.kind==="modifier_item_forcestaff_active" && s.from===3000.434);
   assert.ok(status);
   const interval={"from":3000.434,"end":3000.9,"target":3,"expectedEnd":null,"kind":"modifier_item_forcestaff_active","skill":"item_force_staff","mask":15,"flags":16,"removed":3000.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_forcestaff_active","skill":"item_force_staff","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_force_staff','moves',{"at":1660133,"views":[[1659632,0,0,0],[1659633,1,0,1],[1660132,1,0,1],[1660133,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="item_force_staff" && r.cast===1975 && r.actor===5);
   const expected={"key":"item_force_staff","cast":1975,"origin":[14730,13694],"dest":[14432,13156],"actor":5,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[14731,13694]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
