// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9170099890':[
  ['frogmen_water_bubble_large','badges',{"at":1966034,"views":[[1966033,0,0,0],[1966034,1,0,0],[1976033,1,0,0],[1976034,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_frogmen_water_bubble");
   const status=statuses[8].find(s=>s.skill==="frogmen_water_bubble_large" && s.kind==="modifier_frogmen_water_bubble" && s.from===1966.034);
   assert.ok(status);
   const interval={"from":1966.034,"end":1976.034,"target":8,"expectedEnd":1976.034,"kind":"modifier_frogmen_water_bubble","skill":"frogmen_water_bubble_large","mask":10,"flags":0,"removed":1976.034};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_frogmen_water_bubble","skill":"frogmen_water_bubble_large","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['frogmen_water_bubble_large','casts',{"at":1966034,"views":[[1966033,0,0,0],[1966034,1,0,0],[1966793,1,0,0],[1966794,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="frogmen_water_bubble_large" && r.cast===2192 && r.actor===-1);
   const expected={"key":"frogmen_water_bubble_large","item":false,"actor":-1,"point":[15749,20940],"aim":[15268,20882],"origin":[15749,20940],"at":1966034,"cast":2192,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15750,20940]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
