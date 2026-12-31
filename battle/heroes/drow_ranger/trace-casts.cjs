// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['drow_ranger_glacier','casts',{"at":2269567,"views":[[2269566,0,0,0],[2269567,1,1,1],[2270326,1,1,1],[2270327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="drow_ranger_glacier" && r.cast===7688 && r.actor===1);
   const expected={"key":"drow_ranger_glacier","item":false,"actor":1,"point":[18344,16409],"aim":null,"origin":[18344,16409],"at":2269567,"cast":7688,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18345,16409]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_multishot','casts',{"at":203500,"views":[[203499,0,0,0],[203500,1,1,1],[204259,1,1,1],[204260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="drow_ranger_multishot" && r.cast===493 && r.actor===1);
   const expected={"key":"drow_ranger_multishot","item":false,"actor":1,"point":[22628,13289],"aim":null,"origin":[22628,13289],"at":203500,"cast":493,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22629,13289]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_wave_of_silence','casts',{"at":675267,"views":[[675266,0,0,0],[675267,1,1,1],[676026,1,1,1],[676027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="drow_ranger_wave_of_silence" && r.cast===1925 && r.actor===1);
   const expected={"key":"drow_ranger_wave_of_silence","item":false,"actor":1,"point":[22898,12575],"aim":null,"origin":[22898,12575],"at":675267,"cast":1925,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22899,12575]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
