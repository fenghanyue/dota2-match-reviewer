// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['miniboss_alleviation','badges',{"at":1772933,"views":[[1772932,0,0,0],[1772933,1,0,0],[1773432,1,0,0],[1773433,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_miniboss_alleviation_active");
   const status=statuses[3].find(s=>s.skill==="miniboss_alleviation" && s.kind==="modifier_miniboss_alleviation_active" && s.from===1772.933);
   assert.ok(status);
   const interval={"from":1772.933,"end":1773.433,"target":3,"expectedEnd":1773.433,"kind":"modifier_miniboss_alleviation_active","skill":"miniboss_alleviation","mask":5,"flags":8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_miniboss_alleviation_active","skill":"miniboss_alleviation","rank":5,"benefit":null};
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
