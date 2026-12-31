// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165841397':[
  ['spectre_reality','flights',{"at":183000,"views":[[182932,0,0,0],[182933,1,0,0],[183000,1,0,0],[183066,1,0,0],[183067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="spectre_reality" && r.cast===122 && r.handle===1073743004);
   const expected={"key":"spectre_reality","actor":6,"target":-1,"attack":false,"head":[10727.24,20024.44],"tail":[10679,19936],"cast":122,"handle":1073743004,"from":182933,"targetHandle":11700309};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073743005}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spectre_spectral_dagger','badges',{"at":613467,"views":[[613466,0,0,0],[613467,1,0,1],[623466,1,0,1],[623467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_spectre_spectral_dagger_in_path");
   const status=statuses[0].find(s=>s.skill==="spectre_spectral_dagger" && s.kind==="modifier_spectre_spectral_dagger_in_path" && s.from===613.467);
   assert.ok(status);
   const interval={"from":613.467,"end":623.467,"target":0,"expectedEnd":null,"kind":"modifier_spectre_spectral_dagger_in_path","skill":"spectre_spectral_dagger","mask":15,"flags":0,"removed":623.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_spectre_spectral_dagger_in_path","skill":"spectre_spectral_dagger","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spectre_spectral_dagger','flights',{"at":61417,"views":[[60666,0,0,0],[60667,1,0,0],[61417,1,0,0],[62166,1,0,0],[62167,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="spectre_spectral_dagger" && r.cast===21 && r.handle===1073742050);
   const expected={"key":"spectre_spectral_dagger","actor":6,"target":4,"attack":false,"head":[10732.328358208955,21276.940298507463],"tail":[10672.796992481202,21408.293233082706],"cast":21,"handle":1073742050,"from":60667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742051}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spectre_reality','casts',{"at":182933,"views":[[182932,0,0,0],[182933,1,1,1],[183692,1,1,1],[183693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="spectre_reality" && r.cast===122 && r.actor===6);
   const expected={"key":"spectre_reality","item":false,"actor":6,"point":[10679,19936],"aim":[10755,20075],"origin":[10679,19936],"at":182933,"cast":122,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10680,19936]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spectre_spectral_dagger','casts',{"at":60667,"views":[[60666,0,0,0],[60667,1,1,1],[61426,1,1,1],[61427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="spectre_spectral_dagger" && r.cast===21 && r.actor===6);
   const expected={"key":"spectre_spectral_dagger","item":false,"actor":6,"point":[10487,21825],"aim":[10929,20817],"origin":[10487,21825],"at":60667,"cast":21,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10488,21825]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spectre_spectral_dagger','hits',{"at":62067,"views":[[62066,0,0,0],[62067,1,1,1],[62426,1,1,1],[62427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="spectre_spectral_dagger" && r.at===62067 && r.actor===6 && r.target===4);
   const expected={"key":"spectre_spectral_dagger","actor":6,"at":62067,"target":4,"point":[10887,20733],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10888,20733]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
