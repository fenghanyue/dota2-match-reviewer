// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['satyr_trickster_purge','badges',{"at":789433,"views":[[789432,0,0,0],[789433,1,0,0],[793432,1,0,0],[793433,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_satyr_trickster_purge");
   const status=statuses[4].find(s=>s.skill==="satyr_trickster_purge" && s.kind==="modifier_satyr_trickster_purge" && s.from===789.433);
   assert.ok(status);
   const interval={"from":789.433,"end":793.433,"target":4,"expectedEnd":793.433,"kind":"modifier_satyr_trickster_purge","skill":"satyr_trickster_purge","mask":5,"flags":0,"removed":793.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_satyr_trickster_purge","skill":"satyr_trickster_purge","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
