// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_meat_hook','flights',{"at":102833,"views":[[102799,0,0,0],[102800,1,0,0],[102833,1,0,0],[102866,1,0,0],[102867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="pudge_meat_hook" && r.cast===64 && r.handle===462);
   const expected={"key":"pudge_meat_hook","actor":7,"target":4,"attack":false,"head":[19321.1201511,9919.220381399999],"tail":[19350.252,9971.577],"cast":64,"handle":462,"from":102800,"targetHandle":0,"origin":[19350.252,9971.577],"retract":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:463}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
