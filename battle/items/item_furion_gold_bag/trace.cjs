// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['item_furion_gold_bag','casts',{"at":939400,"views":[[939399,0,0,0],[939400,1,1,1],[940849,1,1,0],[940850,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_furion_gold_bag" && r.cast===1015 && r.actor===0);
   const expected={"key":"item_furion_gold_bag","item":true,"actor":0,"point":[16935,16222],"aim":null,"origin":[16935,16222],"at":939400,"cast":1015,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16936,16222]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
