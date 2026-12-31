// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_disperser','casts',{"at":3524867,"views":[[3524866,0,0,0],[3524867,1,1,1],[3526316,1,1,1],[3526317,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_disperser" && r.cast===3330 && r.actor===0);
   const expected={"key":"item_disperser","item":true,"actor":0,"point":[20399.5,16558],"aim":[20207,16820],"origin":[20399,16558],"at":3524867,"cast":3330,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20400,16558]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_disperser','badges',{"at":3307599,"views":[[3303599,0,0,0],[3303600,0,0,0],[3307599,1,1,0],[3307600,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_disperser_movespeed_buff");
   const status=statuses[3].find(s=>s.skill==="item_disperser" && s.kind==="modifier_disperser_movespeed_buff" && s.from===3303.6);
   assert.ok(status);
   const interval={"from":3303.6,"end":3307.6,"target":3,"expectedEnd":3307.6,"kind":"modifier_disperser_movespeed_buff","skill":"item_disperser","mask":5,"flags":0,"removed":3307.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_disperser_movespeed_buff","skill":"item_disperser","rank":5,"benefit":true};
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
