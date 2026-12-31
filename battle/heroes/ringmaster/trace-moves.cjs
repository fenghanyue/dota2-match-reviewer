// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_whoopee_cushion','moves',{"at":521267,"views":[[520932,0,0,0],[520933,1,1,0],[521266,1,1,0],[521267,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="ringmaster_whoopee_cushion" && r.cast===403 && r.actor===3);
   const expected={"key":"ringmaster_whoopee_cushion","cast":403,"origin":[23109,11745],"dest":[23519,11744],"actor":3,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[23110,11745]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
