// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_blade_mail','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_item_blade_mail_reflect");
   const status=statuses[6].find(s=>s.skill==="item_blade_mail" && s.kind==="modifier_item_blade_mail_reflect" && s.from===821.433);
   assert.ok(status);
   const interval={"from":821.433,"end":826.933,"target":6,"expectedEnd":826.933,"kind":"modifier_item_blade_mail_reflect","skill":"item_blade_mail","mask":10,"flags":0,"removed":826.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_blade_mail_reflect","skill":"item_blade_mail","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(826932);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[821432,0,0,0],[821433,0,0,0],[826932,1,0,1],[826933,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_blade_mail','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_blade_mail" && r.cast===1060 && r.actor===6);
   const expected={"key":"item_blade_mail","item":true,"actor":6,"point":[19379.015037593985,17672.27067669173],"aim":null,"origin":[19377,17669],"at":821433,"cast":1060,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(821433);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19378,17669]}),assert.AssertionError);
   const views=[[821432,0,0,0],[821433,1,0,1],[822882,1,0,1],[822883,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_blade_mail','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_blade_mail" && r.at===818500 && r.actor===6 && r.target===0);
   const expected={"key":"item_blade_mail","actor":6,"at":818500,"target":0,"point":[19256,17567],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(818500);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19257,17567]}),assert.AssertionError);
   const views=[[818499,0,0,0],[818500,1,1,1],[818859,1,1,1],[818860,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
