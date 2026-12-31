// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166429977':[
  ['item_mage_slayer','badges',{"at":999967,"views":[[999966,0,0,0],[999967,1,1,1],[1002966,1,1,1],[1002967,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_mage_slayer_debuff");
   const status=statuses[0].find(s=>s.skill==="item_mage_slayer" && s.kind==="modifier_item_mage_slayer_debuff" && s.from===999.967);
   assert.ok(status);
   const interval={"from":999.967,"end":1002.967,"target":0,"expectedEnd":1002.967,"kind":"modifier_item_mage_slayer_debuff","skill":"item_mage_slayer","mask":15,"flags":0,"removed":1007.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_mage_slayer_debuff","skill":"item_mage_slayer","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_mage_slayer','hits',{"at":611533,"views":[[611532,0,0,0],[611533,1,1,1],[611892,1,1,1],[611893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_mage_slayer" && r.at===611533 && r.actor===6 && r.target===4);
   const expected={"key":"item_mage_slayer","actor":6,"at":611533,"target":4,"point":[18781,9195],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18782,9195]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
