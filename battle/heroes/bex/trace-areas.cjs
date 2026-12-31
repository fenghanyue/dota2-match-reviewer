// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['bex_cosmic_horrors','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="bex_cosmic_horrors" && r.cast===11 && r.owner===0);
   const expected={"key":"bex_cosmic_horrors","actor":4,"cast":11,"owner":0,"point":[10365.889,21109.83],"radius":275,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(40067);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:276}),assert.AssertionError);
   const views=[[40066,0,0,0],[40067,1,1,0],[40341,1,1,0],[40342,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
