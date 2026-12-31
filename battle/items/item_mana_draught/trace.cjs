// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_mana_draught','casts',{"at":1247167,"views":[[1247166,0,0,0],[1247167,1,1,0],[1248616,1,1,0],[1248617,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_mana_draught" && r.cast===3745 && r.actor===2);
   const expected={"key":"item_mana_draught","item":true,"actor":2,"point":[15970,15763],"aim":null,"origin":[15970,15763],"at":1247167,"cast":3745,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15971,15763]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_mana_draught','badges',{"at":1565232,"views":[[1559232,0,0,0],[1559233,0,0,0],[1565232,1,0,1],[1565233,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_mana_draught_regeneration");
   const status=statuses[5].find(s=>s.skill==="item_mana_draught" && s.kind==="modifier_mana_draught_regeneration" && s.from===1559.233);
   assert.ok(status);
   const interval={"from":1559.233,"end":1565.233,"target":5,"expectedEnd":1565.233,"kind":"modifier_mana_draught_regeneration","skill":"item_mana_draught","mask":10,"flags":0,"removed":1565.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_mana_draught_regeneration","skill":"item_mana_draught","rank":5,"benefit":null};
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
