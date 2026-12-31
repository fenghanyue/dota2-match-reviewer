// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['zuus_cloud','areas',{"at":1405200,"views":[[1405199,0,0,0],[1405200,1,0,1],[1435199,1,0,1],[1435200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="zuus_cloud" && r.cast===1991 && r.owner===6260486);
   const expected={"key":"zuus_cloud","actor":9,"cast":1991,"owner":6260486,"point":[24490.094,16469.938],"radius":450,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":30000,"from":1405200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:451}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_lightning_bolt','areas',{"at":7233,"views":[[7232,0,0,0],[7233,1,1,1],[12266,1,1,1],[12267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="zuus_lightning_bolt" && r.cast===4 && r.owner===5146355);
   const expected={"key":"zuus_lightning_bolt","actor":9,"cast":4,"owner":5146355,"point":[14459.031,16714.125],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":5000,"from":7233};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_lightning_bolt','badges',{"at":821200,"views":[[821199,0,0,0],[821200,1,1,1],[821566,1,1,1],[821567,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="zuus_lightning_bolt" && s.kind==="modifier_stunned" && s.from===821.2);
   assert.ok(status);
   const interval={"from":821.2,"end":821.567,"target":0,"expectedEnd":821.5500000000001,"kind":"modifier_stunned","skill":"zuus_lightning_bolt","mask":15,"flags":0,"removed":821.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"zuus_lightning_bolt","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_static_field','badges',{"at":1032200,"views":[[1032199,0,0,0],[1032200,1,1,1],[1033599,1,1,1],[1033600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_zuus_static_field_slow");
   const status=statuses[0].find(s=>s.skill==="zuus_static_field" && s.kind==="modifier_zuus_static_field_slow" && s.from===1032.2);
   assert.ok(status);
   const interval={"from":1032.2,"end":1033.6,"target":0,"expectedEnd":1033.6000000000001,"kind":"modifier_zuus_static_field_slow","skill":"zuus_static_field","mask":15,"flags":0,"removed":1033.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_zuus_static_field_slow","skill":"zuus_static_field","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_arc_lightning','casts',{"at":369967,"views":[[369966,0,0,0],[369967,1,1,1],[370726,1,1,1],[370727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="zuus_arc_lightning" && r.cast===318 && r.actor===9);
   const expected={"key":"zuus_arc_lightning","item":false,"actor":9,"point":[22465,12150],"aim":[22201,11666],"origin":[22465,12150],"at":369967,"cast":318,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22466,12150]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_arc_lightning','hits',{"at":369967,"views":[[369966,0,0,0],[369967,1,1,1],[370326,1,1,1],[370327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="zuus_arc_lightning" && r.at===369967 && r.actor===9 && r.target===2);
   const expected={"key":"zuus_arc_lightning","actor":9,"at":369967,"target":2,"point":[22201,11666],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22202,11666]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_cloud','casts',{"at":1405200,"views":[[1405199,0,0,0],[1405200,1,0,1],[1405959,1,0,1],[1405960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="zuus_cloud" && r.cast===1991 && r.actor===9);
   const expected={"key":"zuus_cloud","item":false,"actor":9,"point":[20768,19040],"aim":null,"origin":[20768,19040],"at":1405200,"cast":1991,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20769,19040]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_lightning_bolt','casts',{"at":7233,"views":[[7232,0,0,0],[7233,1,1,1],[7992,1,1,1],[7993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="zuus_lightning_bolt" && r.cast===4 && r.actor===9);
   const expected={"key":"zuus_lightning_bolt","item":false,"actor":9,"point":[14775.059701492537,17041.044776119405],"aim":[14459,16714],"origin":[14771,17038],"at":7233,"cast":4,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14772,17038]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_lightning_bolt','hits',{"at":7233,"views":[[7232,0,0,0],[7233,1,1,1],[7592,1,1,1],[7593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="zuus_lightning_bolt" && r.at===7233 && r.actor===9 && r.target===4);
   const expected={"key":"zuus_lightning_bolt","actor":9,"at":7233,"target":4,"point":[14459,16714],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14460,16714]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_thundergods_wrath','casts',{"at":695233,"views":[[695232,0,0,0],[695233,1,1,1],[695992,1,1,1],[695993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="zuus_thundergods_wrath" && r.cast===846 && r.actor===9);
   const expected={"key":"zuus_thundergods_wrath","item":false,"actor":9,"point":[17304,16437],"aim":null,"origin":[17304,16437],"at":695233,"cast":846,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17305,16437]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['zuus_thundergods_wrath','hits',{"at":695267,"views":[[695266,0,0,0],[695267,1,1,1],[695626,1,1,1],[695627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="zuus_thundergods_wrath" && r.at===695267 && r.actor===9 && r.target===1);
   const expected={"key":"zuus_thundergods_wrath","actor":9,"at":695267,"target":1,"point":[17181,16183],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17182,16183]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
