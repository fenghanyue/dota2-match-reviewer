// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_black_king_bar','badges',{"at":2030999,"views":[[2021999,0,0,0],[2022000,0,0,0],[2030999,1,1,1],[2031000,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_black_king_bar_immune");
   const status=statuses[1].find(s=>s.skill==="item_black_king_bar" && s.kind==="modifier_black_king_bar_immune" && s.from===2022);
   assert.ok(status);
   const interval={"from":2022,"end":2031,"target":1,"expectedEnd":2031,"kind":"modifier_black_king_bar_immune","skill":"item_black_king_bar","mask":15,"flags":0,"removed":2031};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_black_king_bar_immune","skill":"item_black_king_bar","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_black_king_bar','casts',{"at":2022000,"views":[[2021999,0,0,0],[2022000,1,1,1],[2023449,1,1,1],[2023450,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_black_king_bar" && r.cast===2979 && r.actor===1);
   const expected={"key":"item_black_king_bar","item":true,"actor":1,"point":[13984,14112],"aim":null,"origin":[13984,14112],"at":2022000,"cast":2979,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13985,14112]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249949':[
  ['item_black_king_bar','hits',{"at":1602167,"views":[[1602166,0,0,0],[1602167,1,1,1],[1602526,1,1,1],[1602527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_black_king_bar" && r.at===1602167 && r.actor===0 && r.target===0);
   const expected={"key":"item_black_king_bar","actor":0,"at":1602167,"target":0,"point":[17552,17211],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17553,17211]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_black_king_bar','areas',{"at":3865400,"views":[[3865399,0,0,0],[3865400,1,0,0],[3872399,1,0,0],[3872400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_black_king_bar" && r.cast===10341 && r.owner===6392068);
   const expected={"key":"item_black_king_bar","actor":-1,"cast":10341,"owner":6392068,"point":[12818.25,12659.6875],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":7000,"from":3865400};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
