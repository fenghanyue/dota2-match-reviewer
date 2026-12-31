// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['warpine_raider_seed_shot','badges',{"at":845033,"views":[[845032,0,0,0],[845033,1,0,0],[846032,1,0,0],[846033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_warpine_raider_seed_shot_slow");
   const status=statuses[0].find(s=>s.skill==="warpine_raider_seed_shot" && s.kind==="modifier_warpine_raider_seed_shot_slow" && s.from===845.033);
   assert.ok(status);
   const interval={"from":845.033,"end":846.033,"target":0,"expectedEnd":846.033,"kind":"modifier_warpine_raider_seed_shot_slow","skill":"warpine_raider_seed_shot","mask":5,"flags":0,"removed":846.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_warpine_raider_seed_shot_slow","skill":"warpine_raider_seed_shot","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warpine_raider_seed_shot','hits',{"at":845033,"views":[[845032,0,0,0],[845033,1,0,0],[845392,1,0,0],[845393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="warpine_raider_seed_shot" && r.at===845033 && r.actor===-1 && r.target===0);
   const expected={"key":"warpine_raider_seed_shot","actor":-1,"at":845033,"target":0,"point":[12784,20708],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12785,20708]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166749868':[
  ['warpine_raider_seed_shot','casts',{"at":1328900,"views":[[1328899,0,0,0],[1328900,1,0,1],[1329659,1,0,1],[1329660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="warpine_raider_seed_shot" && r.cast===1513 && r.actor===6);
   const expected={"key":"warpine_raider_seed_shot","item":false,"actor":6,"point":[18373,23892],"aim":[18386,24092],"origin":[18373,23892],"at":1328900,"cast":1513,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18374,23892]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
