// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_urn_of_shadows','casts',{"at":314433,"views":[[314432,0,0,0],[314433,1,1,1],[315882,1,1,1],[315883,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_urn_of_shadows" && r.cast===876 && r.actor===7);
   const expected={"key":"item_urn_of_shadows","item":true,"actor":7,"point":[22675,13139],"aim":[22637,13218],"origin":[22675,13139],"at":314433,"cast":876,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22676,13139]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_urn_of_shadows','hits',{"at":315433,"views":[[315432,0,0,0],[315433,1,1,1],[315792,1,1,1],[315793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_urn_of_shadows" && r.at===315433 && r.actor===7 && r.target===0);
   const expected={"key":"item_urn_of_shadows","actor":7,"at":315433,"target":0,"point":[22545,13061],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22546,13061]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_urn_of_shadows','badges',{"at":474899,"views":[[466899,0,0,0],[466900,0,0,0],[474899,1,1,0],[474900,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_item_urn_heal");
   const status=statuses[2].find(s=>s.skill==="item_urn_of_shadows" && s.kind==="modifier_item_urn_heal" && s.from===466.9);
   assert.ok(status);
   const interval={"from":466.9,"end":474.9,"target":2,"expectedEnd":474.9,"kind":"modifier_item_urn_heal","skill":"item_urn_of_shadows","mask":5,"flags":0,"removed":474.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_urn_heal","skill":"item_urn_of_shadows","rank":5,"benefit":null};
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
