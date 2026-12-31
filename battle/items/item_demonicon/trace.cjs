// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_demonicon','areas',{"at":4337567,"views":[[4337566,0,0,0],[4337567,1,1,0],[4351999,1,1,0],[4352000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_demonicon" && r.cast===4065 && r.owner===4098409);
   const expected={"key":"item_demonicon","actor":3,"cast":4065,"owner":4098409,"point":[20462.656,15684],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_necronomicon_archer_3","axis":null,"phase":0,"normal":65000,"from":4337567};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_demonicon','casts',{"at":4337567,"views":[[4337566,0,0,0],[4337567,1,1,0],[4339016,1,1,0],[4339017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_demonicon" && r.cast===4065 && r.actor===3);
   const expected={"key":"item_demonicon","item":true,"actor":3,"point":[20591,15838],"aim":null,"origin":[20591,15838],"at":4337567,"cast":4065,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20592,15838]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
