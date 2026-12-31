// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['seasonal_dark_carnival_balloon','casts',{"at":719767,"views":[[719766,0,0,0],[719767,1,1,1],[720526,1,1,1],[720527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="seasonal_dark_carnival_balloon" && r.cast===571 && r.actor===0);
   const expected={"key":"seasonal_dark_carnival_balloon","item":false,"actor":0,"point":[17388,20577],"aim":[17314,20369],"origin":[17388,20577],"at":719767,"cast":571,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17389,20577]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
