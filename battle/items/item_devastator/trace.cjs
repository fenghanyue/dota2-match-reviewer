// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_devastator','badges',{"at":1963500,"views":[[1963499,0,0,0],[1963500,1,1,1],[1966166,1,1,1],[1966167,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_devastator_debuff");
   const status=statuses[0].find(s=>s.skill==="item_devastator" && s.kind==="modifier_devastator_debuff" && s.from===1963.5);
   assert.ok(status);
   const interval={"from":1963.5,"end":1966.167,"target":0,"expectedEnd":1967.5,"kind":"modifier_devastator_debuff","skill":"item_devastator","mask":15,"flags":0,"removed":1966.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_devastator_debuff","skill":"item_devastator","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_devastator','hits',{"at":1919767,"views":[[1919766,0,0,0],[1919767,1,1,1],[1920126,1,1,1],[1920127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_devastator" && r.at===1919767 && r.actor===9 && r.target===3);
   const expected={"key":"item_devastator","actor":9,"at":1919767,"target":3,"point":[20077,15700],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20078,15700]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
