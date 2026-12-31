// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_satanic','badges',{"at":2495066,"views":[[2490132,0,0,0],[2490133,0,0,0],[2495066,1,1,1],[2495067,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_satanic_unholy");
   const status=statuses[5].find(s=>s.skill==="item_satanic" && s.kind==="modifier_item_satanic_unholy" && s.from===2490.133);
   assert.ok(status);
   const interval={"from":2490.133,"end":2495.067,"target":5,"expectedEnd":2496.133,"kind":"modifier_item_satanic_unholy","skill":"item_satanic","mask":15,"flags":0,"removed":2495.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_satanic_unholy","skill":"item_satanic","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_satanic','casts',{"at":2490133,"views":[[2490132,0,0,0],[2490133,1,1,1],[2491582,1,1,1],[2491583,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_satanic" && r.cast===3826 && r.actor===5);
   const expected={"key":"item_satanic","item":true,"actor":5,"point":[13386.164179104477,15117.850746268658],"aim":null,"origin":[13386,15118],"at":2490133,"cast":3826,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13387,15118]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
