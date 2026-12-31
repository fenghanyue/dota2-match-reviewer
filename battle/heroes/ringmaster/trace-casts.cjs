// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_impalement','casts',{"at":2067,"views":[[2066,0,0,0],[2067,1,1,1],[2826,1,1,1],[2827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_impalement" && r.cast===2 && r.actor===3);
   const expected={"key":"ringmaster_impalement","item":false,"actor":3,"point":[16871,14815],"aim":null,"origin":[16871,14815],"at":2067,"cast":2,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16872,14815]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_strongman_tonic','casts',{"at":216367,"views":[[216366,0,0,0],[216367,1,1,1],[217126,1,1,1],[217127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_strongman_tonic" && r.cast===133 && r.actor===3);
   const expected={"key":"ringmaster_strongman_tonic","item":false,"actor":3,"point":[21984,10453],"aim":[22161,10307],"origin":[21984,10453],"at":216367,"cast":133,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21985,10453]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_summon_unicycle','casts',{"at":429867,"views":[[429866,0,0,0],[429867,1,1,0],[430626,1,1,0],[430627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_summon_unicycle" && r.cast===318 && r.actor===3);
   const expected={"key":"ringmaster_summon_unicycle","item":false,"actor":3,"point":[16916,12008],"aim":null,"origin":[16916,12008],"at":429867,"cast":318,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16917,12008]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_tame_the_beasts','casts',{"at":107733,"views":[[107732,0,0,0],[107733,1,1,1],[108492,1,1,1],[108493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_tame_the_beasts" && r.cast===46 && r.actor===3);
   const expected={"key":"ringmaster_tame_the_beasts","item":false,"actor":3,"point":[22410,12334],"aim":null,"origin":[22410,12334],"at":107733,"cast":46,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22411,12334]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_the_box','casts',{"at":528533,"views":[[528532,0,0,0],[528533,1,1,1],[529292,1,1,1],[529293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_the_box" && r.cast===421 && r.actor===3);
   const expected={"key":"ringmaster_the_box","item":false,"actor":3,"point":[23262,11479],"aim":null,"origin":[23262,11479],"at":528533,"cast":421,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23263,11479]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_wheel','casts',{"at":518167,"views":[[518166,0,0,0],[518167,1,1,1],[518926,1,1,1],[518927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_wheel" && r.cast===398 && r.actor===3);
   const expected={"key":"ringmaster_wheel","item":false,"actor":3,"point":[22992,11490],"aim":null,"origin":[22992,11490],"at":518167,"cast":398,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22993,11490]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_whoopee_cushion','casts',{"at":520933,"views":[[520932,0,0,0],[520933,1,1,1],[521692,1,1,1],[521693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_whoopee_cushion" && r.cast===403 && r.actor===3);
   const expected={"key":"ringmaster_whoopee_cushion","item":false,"actor":3,"point":[23162,11745],"aim":null,"origin":[23162,11745],"at":520933,"cast":403,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23163,11745]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['ringmaster_spotlight','casts',{"at":2437300,"views":[[2437299,0,0,0],[2437300,1,1,1],[2438059,1,1,0],[2438060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ringmaster_spotlight" && r.cast===2601 && r.actor===3);
   const expected={"key":"ringmaster_spotlight","item":false,"actor":3,"point":[22563,17879],"aim":null,"origin":[22563,17879],"at":2437300,"cast":2601,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22564,17879]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
