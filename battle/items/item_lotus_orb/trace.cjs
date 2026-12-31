// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['item_lotus_orb','badges',{"at":2754799,"views":[[2749799,0,0,0],[2749800,0,0,0],[2754799,1,1,1],[2754800,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_lotus_orb_active");
   const status=statuses[1].find(s=>s.skill==="item_lotus_orb" && s.kind==="modifier_item_lotus_orb_active" && s.from===2749.8);
   assert.ok(status);
   const interval={"from":2749.8,"end":2754.8,"target":1,"expectedEnd":2754.8,"kind":"modifier_item_lotus_orb_active","skill":"item_lotus_orb","mask":15,"flags":0,"removed":2754.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_lotus_orb_active","skill":"item_lotus_orb","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_lotus_orb','casts',{"at":1052500,"views":[[1052499,0,0,0],[1052500,1,1,1],[1053949,1,1,1],[1053950,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_lotus_orb" && r.cast===1139 && r.actor===5);
   const expected={"key":"item_lotus_orb","item":true,"actor":5,"point":[12059.75939849624,20818.225563909775],"aim":[11733,21624],"origin":[12058,20821],"at":1052500,"cast":1139,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12059,20821]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
