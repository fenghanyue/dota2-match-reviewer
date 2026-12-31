// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_meteor_hammer','areas',{"at":750267,"views":[[750266,0,0,0],[750267,1,1,1],[750732,1,1,1],[750733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_meteor_hammer" && r.cast===931 && r.owner===14862527);
   const expected={"key":"item_meteor_hammer","actor":0,"cast":931,"owner":14862527,"point":[16962.469,17039.344],"radius":400,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":750267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_meteor_hammer','channels',{"at":749250,"views":[[748232,0,0,0],[748233,1,1,1],[749250,1,1,1],[750266,1,1,1],[750267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="item_meteor_hammer" && r.cast===931);
   const expected={"key":"item_meteor_hammer","actor":0,"cast":931,"dest":null,"elapsed":1017,"normal":2000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1018}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_meteor_hammer','casts',{"at":748233,"views":[[748232,0,0,0],[748233,1,1,1],[749682,1,1,1],[749683,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_meteor_hammer" && r.cast===931 && r.actor===0);
   const expected={"key":"item_meteor_hammer","item":true,"actor":0,"point":[16515,16643],"aim":null,"origin":[16515,16643],"at":748233,"cast":931,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16516,16643]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165249190':[
  ['item_meteor_hammer','hits',{"at":1700200,"views":[[1700199,0,0,0],[1700200,1,1,1],[1700559,1,1,1],[1700560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_meteor_hammer" && r.at===1700200 && r.actor===9 && r.target===1);
   const expected={"key":"item_meteor_hammer","actor":9,"at":1700200,"target":1,"point":[9679,11506],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9680,11506]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_meteor_hammer','badges',{"at":912400,"views":[[912399,0,0,0],[912400,1,1,1],[918399,1,0,1],[918400,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_meteor_hammer_burn");
   const status=statuses[5].find(s=>s.skill==="item_meteor_hammer" && s.kind==="modifier_item_meteor_hammer_burn" && s.from===912.4);
   assert.ok(status);
   const interval={"from":912.4,"end":918.4,"target":5,"expectedEnd":918.4,"kind":"modifier_item_meteor_hammer_burn","skill":"item_meteor_hammer","mask":15,"flags":0,"removed":918.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_meteor_hammer_burn","skill":"item_meteor_hammer","rank":5,"benefit":null};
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
