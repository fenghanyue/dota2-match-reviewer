// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['ability_lamp_use','channels',{"at":424683,"views":[[424166,0,0,0],[424167,1,1,0],[424683,1,1,0],[425199,1,1,0],[425200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="ability_lamp_use" && r.cast===389);
   const expected={"key":"ability_lamp_use","actor":4,"cast":389,"dest":null,"elapsed":516,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:517}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ability_lamp_use','casts',{"at":424167,"views":[[424166,0,0,0],[424167,1,1,0],[424926,1,1,0],[424927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ability_lamp_use" && r.cast===389 && r.actor===4);
   const expected={"key":"ability_lamp_use","item":false,"actor":4,"point":[8435,17345],"aim":null,"origin":[8435,17345],"at":424167,"cast":389,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[8436,17345]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
