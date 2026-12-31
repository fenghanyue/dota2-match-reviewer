// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_vile_phial','hits',{"at":2075400,"views":[[2075399,0,0,0],[2075400,1,1,1],[2075759,1,1,1],[2075760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_vile_phial" && r.at===2075400 && r.actor===0 && r.target===5);
   const expected={"key":"item_vile_phial","actor":0,"at":2075400,"target":5,"point":[19333,15519],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19334,15519]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['item_vile_phial','badges',{"at":2283433,"views":[[2283432,0,0,0],[2283433,1,1,1],[2293432,1,1,1],[2293433,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_vile_phial_counter");
   const status=statuses[0].find(s=>s.skill==="item_vile_phial" && s.kind==="modifier_item_vile_phial_counter" && s.from===2283.433);
   assert.ok(status);
   const interval={"from":2283.433,"end":2293.433,"target":0,"expectedEnd":2293.433,"kind":"modifier_item_vile_phial_counter","skill":"item_vile_phial","mask":15,"flags":0,"removed":2293.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_vile_phial_counter","skill":"item_vile_phial","rank":5,"benefit":null};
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
