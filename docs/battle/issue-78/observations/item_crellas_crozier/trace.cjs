// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167910844':[
  ['item_crellas_crozier','badges',{"at":3845600,"views":[[3845599,0,0,0],[3845600,1,1,1],[3846099,1,1,1],[3846100,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_crellas_crozier_debuff");
   const status=statuses[0].find(s=>s.skill==="item_crellas_crozier" && s.kind==="modifier_item_crellas_crozier_debuff" && s.from===3845.6);
   assert.ok(status);
   const interval={"from":3845.6,"end":3846.1,"target":0,"expectedEnd":3846.1,"kind":"modifier_item_crellas_crozier_debuff","skill":"item_crellas_crozier","mask":15,"flags":8,"removed":3849.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_crellas_crozier_debuff","skill":"item_crellas_crozier","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_crellas_crozier','casts',{"at":3650000,"views":[[3649999,0,0,0],[3650000,1,1,1],[3651449,1,1,0],[3651450,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_crellas_crozier" && r.cast===5770 && r.actor===4);
   const expected={"key":"item_crellas_crozier","item":true,"actor":4,"point":[19789.834586466164,18037.736842105263],"aim":null,"origin":[19778,18040],"at":3650000,"cast":5770,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19779,18040]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
