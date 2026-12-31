// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['venomancer_noxious_plague','flights',{"at":844367,"views":[[844266,0,0,0],[844267,1,1,0],[844367,1,1,0],[844466,0,0,0],[844467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="venomancer_noxious_plague" && r.cast===823 && r.handle===1073748739);
   const expected={"key":"venomancer_noxious_plague","actor":4,"target":9,"attack":false,"head":[22231.60902255639,10144.03007518797],"tail":[22188,10032],"cast":823,"handle":1073748739,"from":844267,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073748740}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_poison_sting','badges',{"at":748367,"views":[[748366,0,0,0],[748367,1,1,1],[755366,1,1,1],[755367,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_venomancer_poison_sting_ward");
   const status=statuses[5].find(s=>s.skill==="venomancer_poison_sting" && s.kind==="modifier_venomancer_poison_sting_ward" && s.from===748.367);
   assert.ok(status);
   const interval={"from":748.367,"end":755.367,"target":5,"expectedEnd":755.367,"kind":"modifier_venomancer_poison_sting_ward","skill":"venomancer_poison_sting","mask":15,"flags":0,"removed":755.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_venomancer_poison_sting_ward","skill":"venomancer_poison_sting","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_snakebite','badges',{"at":1278833,"views":[[1278832,0,0,0],[1278833,1,1,1],[1284832,1,1,1],[1284833,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_venomancer_snakebite");
   const status=statuses[4].find(s=>s.skill==="venomancer_snakebite" && s.kind==="modifier_venomancer_snakebite" && s.from===1278.833);
   assert.ok(status);
   const interval={"from":1278.833,"end":1284.833,"target":4,"expectedEnd":1284.833,"kind":"modifier_venomancer_snakebite","skill":"venomancer_snakebite","mask":15,"flags":0,"removed":1284.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_venomancer_snakebite","skill":"venomancer_snakebite","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_venomous_gale','badges',{"at":766500,"views":[[766499,0,0,0],[766500,1,1,1],[781499,1,1,0],[781500,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_venomancer_venomous_gale");
   const status=statuses[5].find(s=>s.skill==="venomancer_venomous_gale" && s.kind==="modifier_venomancer_venomous_gale" && s.from===766.5);
   assert.ok(status);
   const interval={"from":766.5,"end":781.5,"target":5,"expectedEnd":781.5,"kind":"modifier_venomancer_venomous_gale","skill":"venomancer_venomous_gale","mask":15,"flags":0,"removed":781.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_venomancer_venomous_gale","skill":"venomancer_venomous_gale","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_venomous_gale','flights',{"at":65967,"views":[[65666,0,0,0],[65667,1,1,0],[65967,1,1,0],[66266,1,1,0],[66267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="venomancer_venomous_gale" && r.cast===14 && r.handle===174);
   const expected={"key":"venomancer_venomous_gale","actor":4,"target":-1,"attack":false,"head":[22440.458241,11360.59677],"tail":[22392.871648199998,11076.555354],"cone":[22380.975,11005.545,125,125],"cast":14,"handle":174,"from":65667,"targetHandle":0,"width":125,"origin":[22380.975,11005.545]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:175}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_noxious_plague','casts',{"at":844233,"views":[[844232,0,0,0],[844233,1,1,1],[844992,1,1,1],[844993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="venomancer_noxious_plague" && r.cast===823 && r.actor===4);
   const expected={"key":"venomancer_noxious_plague","item":false,"actor":4,"point":[22188,10032],"aim":null,"origin":[22188,10032],"at":844233,"cast":823,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22189,10032]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_noxious_plague','hits',{"at":844400,"views":[[844399,0,0,0],[844400,1,1,1],[844739,1,1,1],[844740,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="venomancer_noxious_plague" && r.at===844400 && r.actor===4 && r.target===9);
   const expected={"key":"venomancer_noxious_plague","point":[22270,10245],"actor":4,"target":9,"handle":10453415,"at":844400,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22271,10245]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_plague_ward','casts',{"at":274300,"views":[[274299,0,0,0],[274300,1,1,1],[275059,1,1,1],[275060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="venomancer_plague_ward" && r.cast===176 && r.actor===4);
   const expected={"key":"venomancer_plague_ward","item":false,"actor":4,"point":[22040,11196],"aim":null,"origin":[22040,11196],"at":274300,"cast":176,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22041,11196]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_poison_sting','hits',{"at":37633,"views":[[37632,0,0,0],[37633,1,0,1],[37992,1,0,1],[37993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="venomancer_poison_sting" && r.at===37633 && r.actor===4 && r.target===9);
   const expected={"key":"venomancer_poison_sting","actor":4,"at":37633,"target":9,"point":[21056,11966],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21057,11966]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_snakebite','casts',{"at":141033,"views":[[141032,0,0,0],[141033,1,1,1],[141792,1,1,1],[141793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="venomancer_snakebite" && r.cast===70 && r.actor===4);
   const expected={"key":"venomancer_snakebite","item":false,"actor":4,"point":[22240,10906],"aim":[22499,11120],"origin":[22240,10906],"at":141033,"cast":70,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22241,10906]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_snakebite','hits',{"at":141033,"views":[[141032,0,0,0],[141033,1,1,1],[141392,1,1,1],[141393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="venomancer_snakebite" && r.at===141033 && r.actor===4 && r.target===9);
   const expected={"key":"venomancer_snakebite","actor":4,"at":141033,"target":9,"point":[22499,11120],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22500,11120]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_venomous_gale','casts',{"at":65633,"views":[[65632,0,0,0],[65633,1,1,1],[66392,1,1,1],[66393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="venomancer_venomous_gale" && r.cast===14 && r.actor===4);
   const expected={"key":"venomancer_venomous_gale","item":false,"actor":4,"point":[22363,10960],"aim":null,"origin":[22363,10960],"at":65633,"cast":14,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22364,10960]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['venomancer_venomous_gale','hits',{"at":65700,"views":[[65699,0,0,0],[65700,1,1,1],[66039,1,1,1],[66040,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="venomancer_venomous_gale" && r.at===65700 && r.actor===4 && r.target===8);
   const expected={"key":"venomancer_venomous_gale","point":[22443,11239.5],"actor":4,"target":8,"handle":11125125,"at":65700,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22444,11239.5]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
