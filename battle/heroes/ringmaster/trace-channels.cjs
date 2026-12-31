// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_tame_the_beasts','channels',{"at":108233,"views":[[107732,0,0,0],[107733,1,1,1],[108233,1,1,1],[108732,1,1,1],[108733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="ringmaster_tame_the_beasts" && r.cast===46);
   const expected={"key":"ringmaster_tame_the_beasts","actor":3,"cast":46,"dest":null,"elapsed":500,"normal":1000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:501}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
