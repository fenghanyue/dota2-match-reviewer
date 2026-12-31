// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['item_wind_waker','badges',{"at":3157099,"views":[[3154599,0,0,0],[3154600,0,0,0],[3157099,1,1,1],[3157100,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_wind_waker");
   const status=statuses[3].find(s=>s.skill==="item_wind_waker" && s.kind==="modifier_wind_waker" && s.from===3154.6);
   assert.ok(status);
   const interval={"from":3154.6,"end":3157.1,"target":3,"expectedEnd":3157.1,"kind":"modifier_wind_waker","skill":"item_wind_waker","mask":15,"flags":16,"removed":3157.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_wind_waker","skill":"item_wind_waker","rank":1,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_wind_waker','casts',{"at":3154600,"views":[[3154599,0,0,0],[3154600,1,1,1],[3156049,1,1,0],[3156050,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_wind_waker" && r.cast===2979 && r.actor===3);
   const expected={"key":"item_wind_waker","item":true,"actor":3,"point":[9944,16048],"aim":null,"origin":[9944,16048],"at":3154600,"cast":2979,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9945,16048]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
