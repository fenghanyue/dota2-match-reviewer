// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['rubick_fade_bolt','casts',{"at":107867,"views":[[107866,0,0,0],[107867,1,1,1],[108626,1,1,1],[108627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="rubick_fade_bolt" && r.cast===59 && r.actor===1);
   const expected={"key":"rubick_fade_bolt","item":false,"actor":1,"point":[20846,12198],"aim":null,"origin":[20846,12198],"at":107867,"cast":59,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20847,12198]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rubick_spell_steal','casts',{"at":758600,"views":[[758599,0,0,0],[758600,1,1,1],[758666,1,1,1],[758667,0,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="rubick_spell_steal" && r.cast===607 && r.actor===1);
   const expected={"key":"rubick_spell_steal","item":false,"actor":1,"point":[17808,16103],"aim":[17591,16060],"origin":[17808,16103],"at":758600,"cast":607,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17809,16103]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rubick_telekinesis','casts',{"at":166933,"views":[[166932,0,0,0],[166933,1,1,1],[167692,1,1,1],[167693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="rubick_telekinesis" && r.cast===90 && r.actor===1);
   const expected={"key":"rubick_telekinesis","item":false,"actor":1,"point":[22680,12560],"aim":null,"origin":[22680,12560],"at":166933,"cast":90,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22681,12560]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['rubick_curiosity','innates',{"at":33600,"views":[[33599,1,0,1],[33600,1,0,1],[53599,1,0,1],[53600,1,0,1]],"slot":9},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(9,ms/1000,side).filter(r=>r.key==="rubick_curiosity");
   const expected={"key":"rubick_curiosity"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":418,"at":33.6,"count":2};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rubick_spell_steal','flights',{"at":690750,"views":[[690399,0,0,0],[690400,0,0,0],[690750,1,0,0],[691099,0,0,0],[691100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="rubick_spell_steal" && r.cast===696 && r.handle===1073746608);
   const expected={"key":"rubick_spell_steal","actor":9,"target":9,"attack":false,"head":[10388.887218045113,22115.225563909775],"tail":[10226.410447761195,21899.455223880595],"cast":696,"handle":1073746608,"from":690400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073746609}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
