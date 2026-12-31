// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_tpscroll','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_teleporting");
   const status=statuses[0].find(s=>s.skill==="item_tpscroll" && s.kind==="modifier_teleporting" && s.from===515.533);
   assert.ok(status);
   const interval={"from":515.533,"end":518.533,"target":0,"expectedEnd":518.533,"kind":"modifier_teleporting","skill":"item_tpscroll","mask":15,"flags":0,"removed":518.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_teleporting","skill":"item_tpscroll","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(518532);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[515532,0,0,0],[515533,0,0,0],[518532,1,1,1],[518533,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_tpscroll','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="item_tpscroll" && r.cast===11);
   const expected={"key":"item_tpscroll","actor":9,"cast":11,"dest":[22781,13354],"elapsed":1516,"normal":3000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(23216);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1517}),assert.AssertionError);
   const views=[[21699,0,0,0],[21700,1,0,1],[23216,1,0,1],[24732,1,0,1],[24733,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_tpscroll','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="item_tpscroll" && r.cast===11 && r.actor===9);
   const expected={"key":"item_tpscroll","cast":11,"origin":[15366,17676],"dest":[22781,13354],"actor":9,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(24733);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15367,17676]}),assert.AssertionError);
   const views=[[24732,0,0,0],[24733,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_tpscroll','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_tpscroll" && r.cast===11 && r.actor===9);
   const expected={"key":"item_tpscroll","item":true,"actor":9,"point":[15366,17676],"aim":null,"origin":[15366,17676],"at":21700,"cast":11,"toggle":0,"stat":-1,"charges":1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(21700);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15367,17676]}),assert.AssertionError);
   const views=[[21699,0,0,0],[21700,1,0,1],[23149,1,0,1],[23150,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
