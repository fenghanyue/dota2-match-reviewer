// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['item_veil_of_discord','badges',{"at":674200,"views":[[674199,0,0,0],[674200,1,1,1],[677866,1,1,1],[677867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_veil_of_discord_debuff");
   const status=statuses[5].find(s=>s.skill==="item_veil_of_discord" && s.kind==="modifier_item_veil_of_discord_debuff" && s.from===674.2);
   assert.ok(status);
   const interval={"from":674.2,"end":677.867,"target":5,"expectedEnd":690.2,"kind":"modifier_item_veil_of_discord_debuff","skill":"item_veil_of_discord","mask":15,"flags":0,"removed":677.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_veil_of_discord_debuff","skill":"item_veil_of_discord","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_veil_of_discord','casts',{"at":674200,"views":[[674199,0,0,0],[674200,1,1,1],[675649,1,1,1],[675650,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_veil_of_discord" && r.cast===432 && r.actor===2);
   const expected={"key":"item_veil_of_discord","item":true,"actor":2,"point":[10366,21654],"aim":null,"origin":[10366,21654],"at":674200,"cast":432,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10367,21654]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
