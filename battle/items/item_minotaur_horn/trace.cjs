// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249957':[
  ['item_minotaur_horn','casts',{"at":3417300,"views":[[3417299,0,0,0],[3417300,1,1,1],[3418749,1,1,1],[3418750,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_minotaur_horn" && r.cast===3388 && r.actor===9);
   const expected={"key":"item_minotaur_horn","item":true,"actor":9,"point":[16605,22254],"aim":null,"origin":[16605,22254],"at":3417300,"cast":3388,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16606,22254]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_minotaur_horn','badges',{"at":3529199,"views":[[3526199,0,0,0],[3526200,0,0,0],[3529199,1,1,0],[3529200,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_minotaur_horn_immune");
   const status=statuses[4].find(s=>s.skill==="item_minotaur_horn" && s.kind==="modifier_minotaur_horn_immune" && s.from===3526.2);
   assert.ok(status);
   const interval={"from":3526.2,"end":3529.2,"target":4,"expectedEnd":3529.2,"kind":"modifier_minotaur_horn_immune","skill":"item_minotaur_horn","mask":5,"flags":0,"removed":3529.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_minotaur_horn_immune","skill":"item_minotaur_horn","rank":5,"benefit":null};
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
