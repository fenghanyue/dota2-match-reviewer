// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249993':[
  ['item_jidi_pollen_bag','casts',{"at":2188534,"views":[[2188533,0,0,0],[2188534,1,1,1],[2189983,1,0,1],[2189984,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_jidi_pollen_bag" && r.cast===2560 && r.actor===9);
   const expected={"key":"item_jidi_pollen_bag","item":true,"actor":9,"point":[19873.593984962405,21868.924812030076],"aim":null,"origin":[19873,21869],"at":2188534,"cast":2560,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19874,21869]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_jidi_pollen_bag','hits',{"at":2188534,"views":[[2188533,0,0,0],[2188534,1,1,1],[2188893,1,1,1],[2188894,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_jidi_pollen_bag" && r.at===2188534 && r.actor===9 && r.target===0);
   const expected={"key":"item_jidi_pollen_bag","actor":9,"at":2188534,"target":0,"point":[19412,22397],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19413,22397]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_jidi_pollen_bag','badges',{"at":1303367,"views":[[1303366,0,0,0],[1303367,1,0,1],[1307432,1,0,1],[1307433,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_jidi_pollen_bag");
   const status=statuses[5].find(s=>s.skill==="item_jidi_pollen_bag" && s.kind==="modifier_item_jidi_pollen_bag" && s.from===1303.367);
   assert.ok(status);
   const interval={"from":1303.367,"end":1307.433,"target":5,"expectedEnd":1312.367,"kind":"modifier_item_jidi_pollen_bag","skill":"item_jidi_pollen_bag","mask":15,"flags":0,"removed":1307.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_jidi_pollen_bag","skill":"item_jidi_pollen_bag","rank":5,"benefit":null};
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
