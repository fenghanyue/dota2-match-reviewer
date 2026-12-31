// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_bloodslinger','badges',{"at":981500,"views":[[981499,0,0,0],[981500,1,1,0],[982499,1,1,0],[982500,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_bloodslinger_debuff");
   const status=statuses[5].find(s=>s.skill==="item_bloodslinger" && s.kind==="modifier_item_bloodslinger_debuff" && s.from===981.5);
   assert.ok(status);
   const interval={"from":981.5,"end":982.5,"target":5,"expectedEnd":986.5,"kind":"modifier_item_bloodslinger_debuff","skill":"item_bloodslinger","mask":15,"flags":0,"removed":982.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_bloodslinger_debuff","skill":"item_bloodslinger","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_bloodslinger','casts',{"at":394733,"views":[[394732,0,0,0],[394733,1,1,0],[396182,1,1,0],[396183,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_bloodslinger" && r.cast===362 && r.actor===3);
   const expected={"key":"item_bloodslinger","item":true,"actor":3,"point":[21579,11432],"aim":null,"origin":[21579,11432],"at":394733,"cast":362,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21580,11432]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_bloodslinger','hits',{"at":394733,"views":[[394732,0,0,0],[394733,1,1,0],[395092,1,1,0],[395093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_bloodslinger" && r.at===394733 && r.actor===3 && r.target===3);
   const expected={"key":"item_bloodslinger","actor":3,"at":394733,"target":3,"point":[21579,11432],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21580,11432]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
