// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['black_dragon_fireball','casts',{"at":1098233,"views":[[1098232,0,0,0],[1098233,1,0,0],[1098992,1,0,0],[1098993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="black_dragon_fireball" && r.cast===1481 && r.actor===-1);
   const expected={"key":"black_dragon_fireball","item":false,"actor":-1,"point":[11522,16422],"aim":[11768,16651],"origin":[11522,16422],"at":1098233,"cast":1481,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11523,16422]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165149911':[
  ['black_dragon_fireball','hits',{"at":950667,"views":[[950666,0,0,0],[950667,1,0,0],[951026,1,0,0],[951027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="black_dragon_fireball" && r.at===950667 && r.actor===-1 && r.target===2);
   const expected={"key":"black_dragon_fireball","actor":-1,"at":950667,"target":2,"point":[12095,16526],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12096,16526]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['black_dragon_fireball','badges',{"at":1043500,"views":[[1043499,0,0,0],[1043500,1,0,0],[1044266,1,0,0],[1044267,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_black_dragon_fireball_burn");
   const status=statuses[2].find(s=>s.skill==="black_dragon_fireball" && s.kind==="modifier_black_dragon_fireball_burn" && s.from===1043.5);
   assert.ok(status);
   const interval={"from":1043.5,"end":1044.267,"target":2,"expectedEnd":1044.25,"kind":"modifier_black_dragon_fireball_burn","skill":"black_dragon_fireball","mask":5,"flags":0,"removed":1044.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_black_dragon_fireball_burn","skill":"black_dragon_fireball","rank":5,"benefit":false};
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
