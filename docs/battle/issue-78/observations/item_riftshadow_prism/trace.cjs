// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9168289932':[
  ['item_riftshadow_prism','casts',{"at":3448900,"views":[[3448899,0,0,0],[3448900,1,1,1],[3450349,1,1,1],[3450350,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_riftshadow_prism" && r.cast===4604 && r.actor===6);
   const expected={"key":"item_riftshadow_prism","item":true,"actor":6,"point":[12771,14060],"aim":null,"origin":[12771,14060],"at":3448900,"cast":4604,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12772,14060]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_riftshadow_prism','hits',{"at":3448900,"views":[[3448899,0,0,0],[3448900,1,1,1],[3449259,1,1,1],[3449260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_riftshadow_prism" && r.at===3448900 && r.actor===6 && r.target===6);
   const expected={"key":"item_riftshadow_prism","actor":6,"at":3448900,"target":6,"point":[12771,14060],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12772,14060]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
