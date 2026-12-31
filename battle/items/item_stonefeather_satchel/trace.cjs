// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['item_stonefeather_satchel','casts',{"at":593333,"views":[[593332,0,0,0],[593333,1,1,1],[594782,1,0,0],[594783,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_stonefeather_satchel" && r.cast===579 && r.actor===6);
   const expected={"key":"item_stonefeather_satchel","item":true,"actor":6,"point":[9794.353383458647,20340.45112781955],"aim":null,"origin":[9795,20340],"at":593333,"cast":579,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9796,20340]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
