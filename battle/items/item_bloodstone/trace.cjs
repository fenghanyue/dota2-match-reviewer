// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_bloodstone','badges',{"at":2812600,"views":[[2812599,0,0,0],[2812600,1,1,0],[2818432,1,1,0],[2818433,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_bloodstone_aura");
   const status=statuses[0].find(s=>s.skill==="item_bloodstone" && s.kind==="modifier_item_bloodstone_aura" && s.from===2812.6 && s.auraSerial===220247);
   assert.ok(status);
   const interval={"from":2812.6,"end":2818.433,"target":0,"expectedEnd":2813.1,"kind":"modifier_item_bloodstone_aura","skill":"item_bloodstone","mask":15,"flags":8,"removed":2818.433,"auraSerial":220247};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_bloodstone_aura","skill":"item_bloodstone","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_bloodstone','casts',{"at":2863467,"views":[[2863466,0,0,0],[2863467,1,1,1],[2864916,1,1,1],[2864917,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_bloodstone" && r.cast===2662 && r.actor===5);
   const expected={"key":"item_bloodstone","item":true,"actor":5,"point":[13186,13151],"aim":null,"origin":[13186,13151],"at":2863467,"cast":2662,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13187,13151]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
