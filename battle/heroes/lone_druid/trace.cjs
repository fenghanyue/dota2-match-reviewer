// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['lone_druid_entangle','areas',{"at":89667,"views":[[89666,0,0,0],[89667,1,0,1],[89941,1,0,1],[89942,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lone_druid_entangle" && r.cast===28 && r.owner===0);
   const expected={"key":"lone_druid_entangle","actor":6,"cast":28,"owner":0,"point":[15612.085,15851.389],"radius":350,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_savage_roar','areas',{"at":1393733,"views":[[1393732,0,0,0],[1393733,1,0,1],[1394007,1,0,1],[1394008,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lone_druid_savage_roar" && r.cast===1646 && r.owner===14860609);
   const expected={"key":"lone_druid_savage_roar","actor":6,"cast":1646,"owner":14860609,"point":[19645.941,15399.645],"radius":350,"impact":true,"phase":0,"from":1393733};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_spirit_bear_return','channels',{"at":828817,"views":[[827966,0,0,0],[827967,1,1,1],[828817,1,1,1],[829666,1,1,1],[829667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="lone_druid_spirit_bear_return" && r.cast===798);
   const expected={"key":"lone_druid_spirit_bear_return","actor":-1,"cast":798,"point":[17154,17524],"elapsed":850,"normal":3000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:851}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_entangle','casts',{"at":89633,"views":[[89632,0,0,0],[89633,1,1,1],[90392,1,1,1],[90393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lone_druid_entangle" && r.cast===28 && r.actor===6);
   const expected={"key":"lone_druid_entangle","item":false,"actor":6,"point":[15893.58208955224,16117],"aim":null,"origin":[15888,16117],"at":89633,"cast":28,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15889,16117]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_entangle','hits',{"at":127800,"views":[[127799,0,0,0],[127800,1,1,1],[128159,1,1,1],[128160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="lone_druid_entangle" && r.at===127800 && r.actor===6 && r.target===2);
   const expected={"key":"lone_druid_entangle","actor":6,"at":127800,"target":2,"point":[15871,16240],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15872,16240]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_savage_roar','casts',{"at":1393733,"views":[[1393732,0,0,0],[1393733,1,0,1],[1394492,1,0,1],[1394493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lone_druid_savage_roar" && r.cast===1646 && r.actor===6);
   const expected={"key":"lone_druid_savage_roar","item":false,"actor":6,"point":[19646,15400],"aim":null,"origin":[19646,15400],"at":1393733,"cast":1646,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19647,15400]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_spirit_bear','casts',{"at":164500,"views":[[164499,0,0,0],[164500,1,0,1],[165259,1,0,1],[165260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lone_druid_spirit_bear" && r.cast===91 && r.actor===6);
   const expected={"key":"lone_druid_spirit_bear","item":false,"actor":6,"point":[17675,17241],"aim":null,"origin":[17675,17241],"at":164500,"cast":91,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17676,17241]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_spirit_bear','hits',{"at":140867,"views":[[140866,0,0,0],[140867,1,0,0],[141226,1,0,0],[141227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="lone_druid_spirit_bear" && r.at===140867 && r.actor===-1 && r.target===6);
   const expected={"key":"lone_druid_spirit_bear","actor":-1,"at":140867,"target":6,"point":[16204,15966],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16205,15966]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lone_druid_true_form','casts',{"at":497667,"views":[[497666,0,0,0],[497667,1,1,1],[498426,1,1,1],[498427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lone_druid_true_form" && r.cast===391 && r.actor===6);
   const expected={"key":"lone_druid_true_form","item":false,"actor":6,"point":[16467,16207],"aim":null,"origin":[16467,16207],"at":497667,"cast":391,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16468,16207]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
