// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_holy_locket','badges',{"at":2786867,"views":[[2786866,0,0,0],[2786867,1,1,1],[2787199,1,1,1],[2787200,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_holy_locket_active_buff");
   const status=statuses[6].find(s=>s.skill==="item_holy_locket" && s.kind==="modifier_holy_locket_active_buff" && s.from===2786.867);
   assert.ok(status);
   const interval={"from":2786.867,"end":2787.2,"target":6,"expectedEnd":2790.867,"kind":"modifier_holy_locket_active_buff","skill":"item_holy_locket","mask":15,"flags":0,"removed":2787.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_holy_locket_active_buff","skill":"item_holy_locket","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_holy_locket','casts',{"at":1671767,"views":[[1671766,0,0,0],[1671767,1,1,1],[1673216,1,1,1],[1673217,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_holy_locket" && r.cast===1993 && r.actor===9);
   const expected={"key":"item_holy_locket","item":true,"actor":9,"point":[14977.462686567163,12736.283582089553],"aim":null,"origin":[14975,12739],"at":1671767,"cast":1993,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14976,12739]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
