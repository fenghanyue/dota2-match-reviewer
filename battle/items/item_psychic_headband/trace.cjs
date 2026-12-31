// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['item_psychic_headband','badges',{"at":2014167,"views":[[2014166,0,0,0],[2014167,1,1,1],[2014432,1,1,1],[2014433,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_psychic_headband_active");
   const status=statuses[5].find(s=>s.skill==="item_psychic_headband" && s.kind==="modifier_item_psychic_headband_active" && s.from===2014.167);
   assert.ok(status);
   const interval={"from":2014.167,"end":2014.433,"target":5,"expectedEnd":null,"kind":"modifier_item_psychic_headband_active","skill":"item_psychic_headband","mask":15,"flags":16,"removed":2014.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_psychic_headband_active","skill":"item_psychic_headband","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_psychic_headband','casts',{"at":1405967,"views":[[1405966,0,0,0],[1405967,1,1,0],[1407416,1,1,0],[1407417,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_psychic_headband" && r.cast===1698 && r.actor===1);
   const expected={"key":"item_psychic_headband","item":true,"actor":1,"point":[14524,13605],"aim":[14795,14122],"origin":[14514,13605],"at":1405967,"cast":1698,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14515,13605]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
