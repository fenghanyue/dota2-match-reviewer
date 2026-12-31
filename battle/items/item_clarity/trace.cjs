// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_clarity','badges',{"at":625399,"views":[[600399,0,0,0],[600400,0,0,0],[625399,1,1,0],[625400,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_clarity_potion");
   const status=statuses[1].find(s=>s.skill==="item_clarity" && s.kind==="modifier_clarity_potion" && s.from===600.4);
   assert.ok(status);
   const interval={"from":600.4,"end":625.4,"target":1,"expectedEnd":625.4,"kind":"modifier_clarity_potion","skill":"item_clarity","mask":5,"flags":0,"removed":625.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_clarity_potion","skill":"item_clarity","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_clarity','casts',{"at":28767,"views":[[28766,0,0,0],[28767,1,0,1],[30216,1,0,1],[30217,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_clarity" && r.cast===18 && r.actor===9);
   const expected={"key":"item_clarity","item":true,"actor":9,"point":[22706.97014925373,12315.850746268658],"aim":null,"origin":[22705,12306],"at":28767,"cast":18,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22706,12306]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
