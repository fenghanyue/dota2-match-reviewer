// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167910844':[
  ['item_rapier','casts',{"at":2265833,"views":[[2265832,0,0,0],[2265833,1,1,0],[2267282,1,1,0],[2267283,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_rapier" && r.cast===3759 && r.actor===0);
   const expected={"key":"item_rapier","item":true,"actor":0,"point":[11381.686567164179,12720.992537313432],"aim":null,"origin":[11382,12721],"at":2265833,"cast":3759,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11383,12721]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
