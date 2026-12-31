// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_blood_grenade','badges',{"at":55733,"views":[[55732,0,0,0],[55733,1,1,1],[60732,1,1,1],[60733,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_blood_grenade_debuff");
   const status=statuses[1].find(s=>s.skill==="item_blood_grenade" && s.kind==="modifier_item_blood_grenade_debuff" && s.from===55.733);
   assert.ok(status);
   const interval={"from":55.733,"end":60.733,"target":1,"expectedEnd":60.733,"kind":"modifier_item_blood_grenade_debuff","skill":"item_blood_grenade","mask":15,"flags":0,"removed":60.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_blood_grenade_debuff","skill":"item_blood_grenade","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_blood_grenade','casts',{"at":5633,"views":[[5632,0,0,0],[5633,1,1,1],[7082,1,1,1],[7083,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_blood_grenade" && r.cast===2 && r.actor===9);
   const expected={"key":"item_blood_grenade","item":true,"actor":9,"point":[14990,17219],"aim":null,"origin":[14990,17219],"at":5633,"cast":2,"toggle":0,"stat":-1,"charges":1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14991,17219]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_blood_grenade','hits',{"at":5633,"views":[[5632,0,0,0],[5633,1,1,1],[5992,1,1,1],[5993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_blood_grenade" && r.at===5633 && r.actor===9 && r.target===9);
   const expected={"key":"item_blood_grenade","actor":9,"at":5633,"target":9,"point":[14990,17219],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14991,17219]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
