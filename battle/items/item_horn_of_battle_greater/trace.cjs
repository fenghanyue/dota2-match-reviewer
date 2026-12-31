// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_horn_of_battle_greater','casts',{"at":5163467,"views":[[5163466,0,0,0],[5163467,1,1,1],[5164916,1,0,0],[5164917,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_horn_of_battle_greater" && r.cast===4888 && r.actor===0);
   const expected={"key":"item_horn_of_battle_greater","item":true,"actor":0,"point":[21567,21548],"aim":null,"origin":[21567,21548],"at":5163467,"cast":4888,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21568,21548]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
