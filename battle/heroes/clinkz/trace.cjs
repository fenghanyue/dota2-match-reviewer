// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165769863':[
  ['clinkz_strafe','casts',{"at":772067,"views":[[772066,0,0,0],[772067,1,1,0],[772826,1,1,0],[772827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="clinkz_strafe" && r.cast===549 && r.actor===1);
   const expected={"key":"clinkz_strafe","item":false,"actor":1,"point":[23796.10447761194,15380.507462686568],"aim":null,"origin":[23803,15381],"at":772067,"cast":549,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23804,15381]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249886':[
  ['clinkz_burning_barrage','hits',{"at":2631900,"views":[[2631899,0,0,0],[2631900,1,1,0],[2632259,1,1,0],[2632260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="clinkz_burning_barrage" && r.at===2631900 && r.actor===5 && r.target===0);
   const expected={"key":"clinkz_burning_barrage","actor":5,"at":2631900,"target":0,"point":[9867,9841],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9868,9841]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['clinkz_burning_barrage','channels',{"at":3641900,"views":[[3641866,0,0,0],[3641867,1,1,1],[3641900,1,1,1],[3641933,1,1,1],[3641934,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="clinkz_burning_barrage" && r.cast===9771);
   const expected={"key":"clinkz_burning_barrage","actor":7,"cast":9771,"dest":null,"elapsed":33,"normal":2000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:34}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['clinkz_burning_barrage','flights',{"at":3642300,"views":[[3641866,0,0,0],[3641867,1,0,1],[3642300,1,0,1],[3642733,1,0,1],[3642734,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="clinkz_burning_barrage" && r.cast===9771 && r.handle===36189);
   const expected={"key":"clinkz_burning_barrage","actor":7,"target":-1,"attack":false,"head":[20125.22343709,20165.16620309],"tail":[20295.44638189,20397.47666789],"cone":[20432.334,20584.293,200,200],"cast":9771,"handle":36189,"from":3641867,"targetHandle":0,"origin":[20432.334,20584.293]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:36190}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
