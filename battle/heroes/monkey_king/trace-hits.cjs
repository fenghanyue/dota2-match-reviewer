// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['monkey_king_boundless_strike','hits',{"at":42733,"views":[[42732,0,0,0],[42733,1,0,1],[43092,1,0,1],[43093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="monkey_king_boundless_strike" && r.at===42733 && r.actor===2 && r.target===8);
   const expected={"key":"monkey_king_boundless_strike","actor":2,"at":42733,"target":8,"point":[16607,16355],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16608,16355]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_primal_spring','hits',{"at":1579433,"views":[[1579432,0,0,0],[1579433,1,1,1],[1579792,1,1,1],[1579793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="monkey_king_primal_spring" && r.at===1579433 && r.actor===2 && r.target===8);
   const expected={"key":"monkey_king_primal_spring","actor":2,"at":1579433,"target":8,"point":[14090,14307],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14091,14307]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_tree_dance','hits',{"at":761767,"views":[[761766,0,0,0],[761767,1,1,1],[762126,1,1,1],[762127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="monkey_king_tree_dance" && r.at===761767 && r.actor===2 && r.target===8);
   const expected={"key":"monkey_king_tree_dance","actor":2,"at":761767,"target":8,"point":[17602,16062],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17603,16062]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_wukongs_command','hits',{"at":588433,"views":[[588432,0,0,0],[588433,1,1,1],[588792,1,1,1],[588793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="monkey_king_wukongs_command" && r.at===588433 && r.actor===2 && r.target===5);
   const expected={"key":"monkey_king_wukongs_command","actor":2,"at":588433,"target":5,"point":[21771,12729],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21772,12729]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
