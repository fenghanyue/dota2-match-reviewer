// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['tinker_deploy_turrets','casts',{"at":696867,"views":[[696866,0,0,0],[696867,1,1,1],[697626,1,1,1],[697627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tinker_deploy_turrets" && r.cast===897 && r.actor===3);
   const expected={"key":"tinker_deploy_turrets","item":false,"actor":3,"point":[11404,19340],"aim":null,"origin":[11404,19340],"at":696867,"cast":897,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11405,19340]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_keen_teleport','casts',{"at":389133,"views":[[389132,0,0,0],[389133,1,1,1],[389892,1,1,1],[389893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tinker_keen_teleport" && r.cast===347 && r.actor===3);
   const expected={"key":"tinker_keen_teleport","item":false,"actor":3,"point":[15398,14941],"aim":null,"origin":[15398,14941],"at":389133,"cast":347,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15399,14941]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_laser','casts',{"at":59667,"views":[[59666,0,0,0],[59667,1,1,1],[60426,1,1,1],[60427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tinker_laser" && r.cast===21 && r.actor===3);
   const expected={"key":"tinker_laser","item":false,"actor":3,"point":[15846,16021],"aim":[16379,16316],"origin":[15846,16021],"at":59667,"cast":21,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15847,16021]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','casts',{"at":55067,"views":[[55066,0,0,0],[55067,1,1,1],[55826,1,1,1],[55827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tinker_march_of_the_machines" && r.cast===19 && r.actor===3);
   const expected={"key":"tinker_march_of_the_machines","item":false,"actor":3,"point":[16476,16269],"aim":null,"origin":[16476,16269],"at":55067,"cast":19,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16477,16269]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_rearm','casts',{"at":379100,"views":[[379099,0,0,0],[379100,1,1,1],[379859,1,1,1],[379860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tinker_rearm" && r.cast===329 && r.actor===3);
   const expected={"key":"tinker_rearm","item":false,"actor":3,"point":[15112,14985],"aim":null,"origin":[15112,14985],"at":379100,"cast":329,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15113,14985]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_warp_grenade','casts',{"at":1119400,"views":[[1119399,0,0,0],[1119400,1,1,1],[1120159,1,1,0],[1120160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tinker_warp_grenade" && r.cast===1802 && r.actor===3);
   const expected={"key":"tinker_warp_grenade","item":false,"actor":3,"point":[11849,22216],"aim":[11908,22850],"origin":[11849,22216],"at":1119400,"cast":1802,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11850,22216]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
