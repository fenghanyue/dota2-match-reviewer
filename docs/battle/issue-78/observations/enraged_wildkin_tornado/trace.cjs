// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169199960':[
  ['enraged_wildkin_tornado','casts',{"at":684733,"views":[[684732,0,0,0],[684733,1,1,1],[685492,1,1,1],[685493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enraged_wildkin_tornado" && r.cast===654 && r.actor===5);
   const expected={"key":"enraged_wildkin_tornado","item":false,"actor":5,"point":[21436,9332],"aim":[21001,9956],"origin":[21436,9332],"at":684733,"cast":654,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21437,9332]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enraged_wildkin_tornado','channels',{"at":684766,"views":[[684732,0,0,0],[684733,1,1,1],[684766,1,1,1],[684799,1,1,1],[684800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="enraged_wildkin_tornado" && r.cast===654);
   const expected={"key":"enraged_wildkin_tornado","actor":5,"cast":654,"dest":null,"elapsed":33,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:34}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
