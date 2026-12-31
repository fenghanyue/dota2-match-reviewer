// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_phylactery','badges',{"at":3029467,"views":[[3029466,0,0,0],[3029467,1,1,1],[3031466,1,1,1],[3031467,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_phylactery_slow");
   const status=statuses[5].find(s=>s.skill==="item_phylactery" && s.kind==="modifier_item_phylactery_slow" && s.from===3029.467);
   assert.ok(status);
   const interval={"from":3029.467,"end":3031.467,"target":5,"expectedEnd":3031.467,"kind":"modifier_item_phylactery_slow","skill":"item_phylactery","mask":15,"flags":0,"removed":3031.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_phylactery_slow","skill":"item_phylactery","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_phylactery','hits',{"at":2481167,"views":[[2481166,0,0,0],[2481167,1,1,1],[2481526,1,1,1],[2481527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_phylactery" && r.at===2481167 && r.actor===4 && r.target===8);
   const expected={"key":"item_phylactery","actor":4,"at":2481167,"target":8,"point":[18814,9906],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18815,9906]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
