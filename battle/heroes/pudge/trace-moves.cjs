// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_dismember','moves',{"at":500667,"views":[[499399,0,0,0],[499400,1,0,0],[500666,1,0,0],[500667,1,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="pudge_dismember" && r.cast===451 && r.actor===3);
   const expected={"key":"pudge_dismember","cast":451,"origin":[15557,15770],"dest":[15645,15726],"actor":3,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15558,15770]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','moves',{"at":102867,"views":[[102799,0,0,0],[102800,1,0,0],[102866,1,0,0],[102867,1,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="pudge_meat_hook" && r.cast===64 && r.actor===4);
   const expected={"key":"pudge_meat_hook","cast":64,"origin":[19350,9972],"dest":[19369,9873],"actor":4,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[19351,9972]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
