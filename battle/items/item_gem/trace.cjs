// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_gem','areas',{"at":2220767,"views":[[2220766,0,0,0],[2220767,1,0,1],[2224799,1,0,1],[2224800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_gem" && r.cast===2625 && r.owner===1755327);
   const expected={"key":"item_gem","actor":9,"cast":2625,"owner":1755327,"point":[13543.5,13773.9375],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":2220767};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_gem','casts',{"at":2220767,"views":[[2220766,0,0,0],[2220767,1,0,1],[2222216,1,0,1],[2222217,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_gem" && r.cast===2625 && r.actor===9);
   const expected={"key":"item_gem","item":true,"actor":9,"point":[13754,13598],"aim":null,"origin":[13754,13598],"at":2220767,"cast":2625,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13755,13598]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
