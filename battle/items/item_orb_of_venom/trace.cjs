// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['item_orb_of_venom','badges',{"at":1117367,"views":[[1117366,0,0,0],[1117367,1,1,1],[1120366,1,1,1],[1120367,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_orb_of_venom_slow");
   const status=statuses[1].find(s=>s.skill==="item_orb_of_venom" && s.kind==="modifier_item_orb_of_venom_slow" && s.from===1117.367);
   assert.ok(status);
   const interval={"from":1117.367,"end":1120.367,"target":1,"expectedEnd":1120.367,"kind":"modifier_item_orb_of_venom_slow","skill":"item_orb_of_venom","mask":15,"flags":0,"removed":1120.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_orb_of_venom_slow","skill":"item_orb_of_venom","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_orb_of_venom','hits',{"at":1118367,"views":[[1118366,0,0,0],[1118367,1,1,1],[1118726,1,1,1],[1118727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_orb_of_venom" && r.at===1118367 && r.actor===6 && r.target===1);
   const expected={"key":"item_orb_of_venom","actor":6,"at":1118367,"target":1,"point":[10093,21006],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10094,21006]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
