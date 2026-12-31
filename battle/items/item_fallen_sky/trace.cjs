// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166799960':[
  ['item_fallen_sky','casts',{"at":3254034,"views":[[3254033,0,0,0],[3254034,1,0,1],[3255483,1,0,1],[3255484,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_fallen_sky" && r.cast===3410 && r.actor===8);
   const expected={"key":"item_fallen_sky","item":true,"actor":8,"point":[19812,22514],"aim":null,"origin":[19812,22514],"at":3254034,"cast":3410,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19813,22514]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_fallen_sky','badges',{"at":4205567,"views":[[4205566,0,0,0],[4205567,1,1,0],[4209966,1,1,0],[4209967,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_item_fallen_sky_burn");
   const status=statuses[3].find(s=>s.skill==="item_fallen_sky" && s.kind==="modifier_item_fallen_sky_burn" && s.from===4205.567);
   assert.ok(status);
   const interval={"from":4205.567,"end":4209.967,"target":3,"expectedEnd":4211.567,"kind":"modifier_item_fallen_sky_burn","skill":"item_fallen_sky","mask":15,"flags":0,"removed":4209.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_fallen_sky_burn","skill":"item_fallen_sky","rank":5,"benefit":null};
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
