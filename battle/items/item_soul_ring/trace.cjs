// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_soul_ring','badges',{"at":719399,"views":[[709399,0,0,0],[709400,0,0,0],[719399,1,1,0],[719400,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_item_soul_ring_buff");
   const status=statuses[3].find(s=>s.skill==="item_soul_ring" && s.kind==="modifier_item_soul_ring_buff" && s.from===709.4);
   assert.ok(status);
   const interval={"from":709.4,"end":719.4,"target":3,"expectedEnd":719.4,"kind":"modifier_item_soul_ring_buff","skill":"item_soul_ring","mask":5,"flags":0,"removed":719.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_soul_ring_buff","skill":"item_soul_ring","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_soul_ring','casts',{"at":313767,"views":[[313766,0,0,0],[313767,1,1,1],[315216,1,1,1],[315217,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_soul_ring" && r.cast===259 && r.actor===4);
   const expected={"key":"item_soul_ring","item":true,"actor":4,"point":[12334.313432835821,21839.16417910448],"aim":null,"origin":[12338,21850],"at":313767,"cast":259,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12339,21850]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_soul_ring','hits',{"at":313767,"views":[[313766,0,0,0],[313767,1,1,1],[314126,1,1,1],[314127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_soul_ring" && r.at===313767 && r.actor===4 && r.target===4);
   const expected={"key":"item_soul_ring","actor":4,"at":313767,"target":4,"point":[12338,21850],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12339,21850]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
