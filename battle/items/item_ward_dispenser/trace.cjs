// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_ward_dispenser','areas',{"at":35600,"views":[[35599,0,0,0],[35600,1,0,1],[240799,1,0,1],[240800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_ward_dispenser" && r.cast===20 && r.owner===16271146);
   const expected={"key":"item_ward_dispenser","actor":9,"cast":20,"owner":16271146,"point":[20752.375,11585.75],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_sentry_wards","axis":null,"phase":0,"normal":0,"from":35600};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_ward_dispenser','casts',{"at":31167,"views":[[31166,0,0,0],[31167,1,0,1],[32616,1,0,1],[32617,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_ward_dispenser" && r.cast===19 && r.actor===9);
   const expected={"key":"item_ward_dispenser","item":true,"actor":9,"point":[22084.597014925374,12443],"aim":null,"origin":[22075,12443],"at":31167,"cast":19,"toggle":0,"stat":-1,"charges":1,"trigger":false,"switchWard":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22076,12443]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
