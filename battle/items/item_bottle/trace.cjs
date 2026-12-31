// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_bottle','casts',{"at":171967,"views":[[171966,0,0,0],[171967,1,1,1],[173416,1,1,1],[173417,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_bottle" && r.cast===417 && r.actor===2);
   const expected={"key":"item_bottle","item":true,"actor":2,"point":[15489.119402985074,15449.089552238805],"aim":null,"origin":[15497,15455],"at":171967,"cast":417,"toggle":0,"stat":-1,"charges":2,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15498,15455]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_bottle','badges',{"at":114599,"views":[[111899,0,0,0],[111900,0,0,0],[114599,1,1,0],[114600,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_bottle_regeneration");
   const status=statuses[2].find(s=>s.skill==="item_bottle" && s.kind==="modifier_bottle_regeneration" && s.from===111.9);
   assert.ok(status);
   const interval={"from":111.9,"end":114.6,"target":2,"expectedEnd":114.60000000000001,"kind":"modifier_bottle_regeneration","skill":"item_bottle","mask":15,"flags":0,"removed":114.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bottle_regeneration","skill":"item_bottle","rank":5,"benefit":true};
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
