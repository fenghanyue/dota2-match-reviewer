// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_giants_ring','badges',{"at":4716500,"views":[[4716499,0,0,0],[4716500,1,1,1],[4716599,1,1,1],[4716600,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_giants_ring_visual");
   const status=statuses[5].find(s=>s.skill==="item_giants_ring" && s.kind==="modifier_item_giants_ring_visual" && s.from===4716.5);
   assert.ok(status);
   const interval={"from":4716.5,"end":4716.6,"target":5,"expectedEnd":4716.6,"kind":"modifier_item_giants_ring_visual","skill":"item_giants_ring","mask":15,"flags":8,"removed":4717.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_giants_ring_visual","skill":"item_giants_ring","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_giants_ring','hits',{"at":4721634,"views":[[4721633,0,0,0],[4721634,1,1,1],[4721993,1,1,1],[4721994,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_giants_ring" && r.at===4721634 && r.actor===0 && r.target===9);
   const expected={"key":"item_giants_ring","actor":0,"at":4721634,"target":9,"point":[22124,19245],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22125,19245]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
