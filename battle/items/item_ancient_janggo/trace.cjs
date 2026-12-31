// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_ancient_janggo','badges',{"at":1198867,"views":[[1198866,0,0,0],[1198867,1,0,1],[1205566,1,0,1],[1205567,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_ancient_janggo_aura");
   const status=statuses[5].find(s=>s.skill==="item_ancient_janggo" && s.kind==="modifier_item_ancient_janggo_aura" && s.from===1198.867 && s.auraSerial===95128);
   assert.ok(status);
   const interval={"from":1198.867,"end":1205.567,"target":5,"expectedEnd":1199.367,"kind":"modifier_item_ancient_janggo_aura","skill":"item_ancient_janggo","mask":10,"flags":8,"removed":1205.567,"auraSerial":95128};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_ancient_janggo_aura","skill":"item_ancient_janggo","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_ancient_janggo','casts',{"at":1017933,"views":[[1017932,0,0,0],[1017933,1,0,1],[1019382,1,0,1],[1019383,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_ancient_janggo" && r.cast===890 && r.actor===7);
   const expected={"key":"item_ancient_janggo","item":true,"actor":7,"point":[14791,16736],"aim":null,"origin":[14791,16736],"at":1017933,"cast":890,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14792,16736]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
