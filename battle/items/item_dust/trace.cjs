// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_dust','casts',{"at":1772633,"views":[[1772632,0,0,0],[1772633,1,1,1],[1774082,1,1,1],[1774083,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_dust" && r.cast===2603 && r.actor===0);
   const expected={"key":"item_dust","item":true,"actor":0,"point":[23040.492537313432,16649.044776119405],"aim":null,"origin":[23041,16663],"at":1772633,"cast":2603,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23042,16663]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165249190':[
  ['item_dust','hits',{"at":848100,"views":[[848099,0,0,0],[848100,1,1,1],[848459,1,1,1],[848460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_dust" && r.at===848100 && r.actor===7 && r.target===2);
   const expected={"key":"item_dust","actor":7,"at":848100,"target":2,"point":[21299,12269],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21300,12269]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_dust','areas',{"at":1677467,"views":[[1677466,0,0,0],[1677467,1,1,1],[1689466,1,1,1],[1689467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_dust" && r.cast===2002 && r.owner===8341124);
   const expected={"key":"item_dust","actor":5,"cast":2002,"owner":8341124,"point":[15138.375,11673.906],"radius":1050,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":1677467};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1051}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_dust','badges',{"at":1223900,"views":[[1223899,0,0,0],[1223900,1,1,1],[1225732,1,1,1],[1225733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_dustofappearance");
   const status=statuses[0].find(s=>s.skill==="item_dust" && s.kind==="modifier_item_dustofappearance" && s.from===1223.9);
   assert.ok(status);
   const interval={"from":1223.9,"end":1225.733,"target":0,"expectedEnd":1231.9,"kind":"modifier_item_dustofappearance","skill":"item_dust","mask":15,"flags":8,"removed":1225.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_dustofappearance","skill":"item_dust","rank":5,"benefit":false};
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
