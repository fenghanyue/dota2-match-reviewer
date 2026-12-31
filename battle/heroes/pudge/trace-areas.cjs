// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_meat_hook','areas',{"at":102800,"views":[[102799,0,0,0],[102800,1,0,1],[103074,1,0,1],[103075,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="pudge_meat_hook" && r.cast===64 && r.owner===10962363);
   const expected={"key":"pudge_meat_hook","actor":7,"cast":64,"owner":10962363,"point":[19350.252,9971.577],"radius":0,"impact":true,"phase":0,"target":4,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
