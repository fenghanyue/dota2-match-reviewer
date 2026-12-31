// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['satyr_soulstealer_mana_burn','casts',{"at":485600,"views":[[485599,0,0,0],[485600,1,1,0],[486359,1,1,0],[486360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="satyr_soulstealer_mana_burn" && r.cast===358 && r.actor===4);
   const expected={"key":"satyr_soulstealer_mana_burn","item":false,"actor":4,"point":[11183,20528],"aim":[11314,20477],"origin":[11183,20528],"at":485600,"cast":358,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11184,20528]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
