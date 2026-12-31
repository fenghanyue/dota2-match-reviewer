// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_witch_blade','badges',{"at":1687433,"views":[[1687432,0,0,0],[1687433,1,1,1],[1689866,1,1,1],[1689867,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_witch_blade_slow");
   const status=statuses[0].find(s=>s.skill==="item_witch_blade" && s.kind==="modifier_item_witch_blade_slow" && s.from===1687.433);
   assert.ok(status);
   const interval={"from":1687.433,"end":1689.867,"target":0,"expectedEnd":1691.433,"kind":"modifier_item_witch_blade_slow","skill":"item_witch_blade","mask":15,"flags":0,"removed":1689.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_witch_blade_slow","skill":"item_witch_blade","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_witch_blade','hits',{"at":1447000,"views":[[1446999,0,0,0],[1447000,1,1,1],[1447359,1,1,1],[1447360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_witch_blade" && r.at===1447000 && r.actor===9 && r.target===4);
   const expected={"key":"item_witch_blade","actor":9,"at":1447000,"target":4,"point":[14016,14053],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14017,14053]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
