// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166749868':[
  ['forest_troll_high_priest_heal','casts',{"at":178533,"views":[[178532,0,0,0],[178533,1,1,1],[179292,1,1,1],[179293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="forest_troll_high_priest_heal" && r.cast===110 && r.actor===6);
   const expected={"key":"forest_troll_high_priest_heal","item":false,"actor":6,"point":[22768,12725],"aim":null,"origin":[22768,12725],"at":178533,"cast":110,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22769,12725]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
