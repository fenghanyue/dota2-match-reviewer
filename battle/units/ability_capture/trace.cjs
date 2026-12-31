// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['ability_capture','channels',{"at":1787633,"views":[[1785666,0,0,0],[1785667,1,1,1],[1787633,1,1,1],[1789599,1,1,0],[1789600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="ability_capture" && r.cast===2631);
   const expected={"key":"ability_capture","actor":4,"cast":2631,"dest":null,"elapsed":1966,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1967}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ability_capture','casts',{"at":1785667,"views":[[1785666,0,0,0],[1785667,1,1,1],[1786426,1,1,1],[1786427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ability_capture" && r.cast===2631 && r.actor===4);
   const expected={"key":"ability_capture","item":false,"actor":4,"point":[20159,15990],"aim":null,"origin":[20159,15990],"at":1785667,"cast":2631,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20160,15990]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
