// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['morphling_adaptive_strike_agi','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.cast===410 && r.actor===9);
   const expected={"key":"morphling_adaptive_strike_agi","item":false,"actor":9,"point":[10597,20288],"aim":[10222,19995],"origin":[10597,20288],"at":548800,"cast":410,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(548800);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10598,20288]}),assert.AssertionError);
   const views=[[548799,0,0,0],[548800,1,1,1],[549559,1,1,1],[549560,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_agi','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_morph_agi" && r.cast===3 && r.actor===9);
   const expected={"key":"morphling_morph_agi","item":false,"actor":9,"point":[18117,22023],"aim":null,"origin":[18117,22023],"at":23133,"cast":3,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(23133);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18118,22023]}),assert.AssertionError);
   const views=[[23132,0,0,0],[23133,1,0,1],[23892,1,0,1],[23893,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_replicate','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_morph_replicate" && r.cast===884 && r.actor===9);
   const expected={"key":"morphling_morph_replicate","item":false,"actor":9,"point":[9806.90977443609,19616.61654135338],"aim":null,"origin":[9807,19617],"at":1029267,"cast":884,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(1029267);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9808,19617]}),assert.AssertionError);
   const views=[[1029266,0,0,0],[1029267,1,1,1],[1030026,1,1,1],[1030027,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_str','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_morph_str" && r.cast===11 && r.actor===9);
   const expected={"key":"morphling_morph_str","item":false,"actor":9,"point":[11047,20837],"aim":null,"origin":[11047,20837],"at":33200,"cast":11,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(33200);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11048,20837]}),assert.AssertionError);
   const views=[[33199,0,0,0],[33200,1,1,1],[33959,1,1,1],[33960,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_replicate','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_replicate" && r.cast===879 && r.actor===9);
   const expected={"key":"morphling_replicate","item":false,"actor":9,"point":[9946,19409],"aim":[10260,19504],"origin":[9946,19409],"at":1026867,"cast":879,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(1026867);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9947,19409]}),assert.AssertionError);
   const views=[[1026866,0,0,0],[1026867,1,1,1],[1027626,1,1,1],[1027627,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_waveform" && r.cast===73 && r.actor===9);
   const expected={"key":"morphling_waveform","item":false,"actor":9,"point":[11151,20614],"aim":null,"origin":[11151,20614],"at":134600,"cast":73,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(134600);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11152,20614]}),assert.AssertionError);
   const views=[[134599,0,0,0],[134600,1,1,1],[135359,1,1,1],[135360,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
