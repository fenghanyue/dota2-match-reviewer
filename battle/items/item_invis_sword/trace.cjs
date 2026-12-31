// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_invis_sword','badges',{"at":1645832,"views":[[1633832,0,0,0],[1633833,0,0,0],[1645832,1,0,1],[1645833,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_item_invisibility_edge_windwalk");
   const status=statuses[7].find(s=>s.skill==="item_invis_sword" && s.kind==="modifier_item_invisibility_edge_windwalk" && s.from===1633.833);
   assert.ok(status);
   const interval={"from":1633.833,"end":1645.833,"target":7,"expectedEnd":1650.833,"kind":"modifier_item_invisibility_edge_windwalk","skill":"item_invis_sword","mask":10,"flags":0,"removed":1645.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_invisibility_edge_windwalk","skill":"item_invis_sword","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_invis_sword','casts',{"at":1633833,"views":[[1633832,0,0,0],[1633833,1,0,1],[1635282,1,0,1],[1635283,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_invis_sword" && r.cast===2367 && r.actor===7);
   const expected={"key":"item_invis_sword","item":true,"actor":7,"point":[21643.406015037595,14761.270676691729],"aim":null,"origin":[21656,14758],"at":1633833,"cast":2367,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21657,14758]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
