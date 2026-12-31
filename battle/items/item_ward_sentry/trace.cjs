// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_ward_sentry','areas',{"at":14867,"views":[[14866,0,0,0],[14867,1,0,1],[434866,1,0,1],[434867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_ward_sentry" && r.cast===8 && r.owner===3704584);
   const expected={"key":"item_ward_sentry","actor":8,"cast":8,"owner":3704584,"point":[14891.1875,16397.219],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_sentry_wards","axis":null,"phase":0,"normal":0,"from":14867};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_ward_sentry','casts',{"at":14867,"views":[[14866,0,0,0],[14867,1,1,1],[16316,1,1,1],[16317,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_ward_sentry" && r.cast===8 && r.actor===8);
   const expected={"key":"item_ward_sentry","item":true,"actor":8,"point":[14630,16737],"aim":null,"origin":[14630,16737],"at":14867,"cast":8,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14631,16737]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
