// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_glimmer_cape','badges',{"at":1746567,"views":[[1746566,0,0,0],[1746567,1,1,1],[1749999,1,0,1],[1750000,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_item_glimmer_cape_fade");
   const status=statuses[6].find(s=>s.skill==="item_glimmer_cape" && s.kind==="modifier_item_glimmer_cape_fade" && s.from===1746.567);
   assert.ok(status);
   const interval={"from":1746.567,"end":1750,"target":6,"expectedEnd":1751.567,"kind":"modifier_item_glimmer_cape_fade","skill":"item_glimmer_cape","mask":15,"flags":0,"removed":1750};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_glimmer_cape_fade","skill":"item_glimmer_cape","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_glimmer_cape','casts',{"at":1555700,"views":[[1555699,0,0,0],[1555700,1,1,1],[1557149,1,0,1],[1557150,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_glimmer_cape" && r.cast===2264 && r.actor===8);
   const expected={"key":"item_glimmer_cape","item":true,"actor":8,"point":[17608.96992481203,16964.977443609023],"aim":null,"origin":[17613,16968],"at":1555700,"cast":2264,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17614,16968]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
