// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_caduceus','casts',{"at":3645200,"views":[[3645199,0,0,0],[3645200,1,1,0],[3646649,1,1,0],[3646650,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_caduceus" && r.cast===3474 && r.actor===4);
   const expected={"key":"item_caduceus","item":true,"actor":4,"point":[11125,11875],"aim":null,"origin":[11125,11875],"at":3645200,"cast":3474,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11126,11875]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_caduceus','hits',{"at":3624467,"views":[[3624466,0,0,0],[3624467,1,1,1],[3624826,1,1,1],[3624827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_caduceus" && r.at===3624467 && r.actor===4 && r.target===7);
   const expected={"key":"item_caduceus","actor":4,"at":3624467,"target":7,"point":[14018,12038],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14019,12038]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_caduceus','badges',{"at":3621467,"views":[[3621466,0,0,0],[3621467,1,1,1],[3623766,1,1,1],[3623767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_caduceus_slow");
   const status=statuses[0].find(s=>s.skill==="item_caduceus" && s.kind==="modifier_item_caduceus_slow" && s.from===3621.467);
   assert.ok(status);
   const interval={"from":3621.467,"end":3623.767,"target":0,"expectedEnd":3623.7670000000003,"kind":"modifier_item_caduceus_slow","skill":"item_caduceus","mask":15,"flags":0,"removed":3623.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_caduceus_slow","skill":"item_caduceus","rank":5,"benefit":null};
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
