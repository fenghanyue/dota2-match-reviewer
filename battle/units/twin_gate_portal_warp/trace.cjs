// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['twin_gate_portal_warp','casts',{"at":1493233,"views":[[1493232,0,0,0],[1493233,1,0,1],[1493992,1,0,1],[1493993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="twin_gate_portal_warp" && r.cast===4694 && r.actor===5);
   const expected={"key":"twin_gate_portal_warp","item":false,"actor":5,"point":[13288,24738],"aim":null,"origin":[13288,24738],"at":1493233,"cast":4694,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13289,24738]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['twin_gate_portal_warp','channels',{"at":13800,"views":[[11799,0,0,0],[11800,1,1,0],[13800,1,1,0],[15799,1,1,0],[15800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="twin_gate_portal_warp" && r.cast===1);
   const expected={"key":"twin_gate_portal_warp","actor":0,"cast":1,"dest":null,"elapsed":2000,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:2001}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
