// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166429977':[
  ['kez_falcon_rush','flights',{"at":1749900,"views":[[1749832,0,0,0],[1749833,1,0,0],[1749900,1,0,0],[1749966,1,0,0],[1749967,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="kez_falcon_rush" && r.cast===2511 && r.handle===1073751449);
   const expected={"key":"kez_falcon_rush","actor":6,"target":-1,"attack":false,"head":[14578.5,11676],"tail":[14668,11776],"cast":2511,"handle":1073751449,"from":1749833,"targetHandle":11077457};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073751450}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_talon_toss','badges',{"at":1128267,"views":[[1128266,0,0,0],[1128267,1,1,1],[1131032,1,1,1],[1131033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_kez_talon_toss_silence");
   const status=statuses[0].find(s=>s.skill==="kez_talon_toss" && s.kind==="modifier_kez_talon_toss_silence" && s.from===1128.267);
   assert.ok(status);
   const interval={"from":1128.267,"end":1131.033,"target":0,"expectedEnd":1131.017,"kind":"modifier_kez_talon_toss_silence","skill":"kez_talon_toss","mask":15,"flags":4,"removed":1131.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kez_talon_toss_silence","skill":"kez_talon_toss","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_talon_toss','flights',{"at":594317,"views":[[594166,0,0,0],[594167,1,0,0],[594317,1,0,0],[594466,1,0,0],[594467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="kez_talon_toss" && r.cast===606 && r.handle===1073745198);
   const expected={"key":"kez_talon_toss","actor":6,"target":1,"attack":false,"head":[21360.878787878788,9629.757575757576],"tail":[21548,9847],"cast":606,"handle":1073745198,"from":594167,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745199}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_echo_slash','casts',{"at":7700,"views":[[7699,0,0,0],[7700,1,1,1],[7799,1,1,1],[7800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="kez_echo_slash" && r.cast===4 && r.actor===6);
   const expected={"key":"kez_echo_slash","item":false,"actor":6,"point":[17162,14177],"aim":null,"origin":[17162,14177],"at":7700,"cast":4,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17163,14177]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_echo_slash','hits',{"at":7800,"views":[[7799,0,0,0],[7800,1,1,1],[8084,1,1,1],[8085,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="kez_echo_slash" && r.at===7800 && r.actor===6 && r.target===1);
   const expected={"key":"kez_echo_slash","actor":6,"at":7800,"target":1,"point":[17115,14055],"phase":0,"flash":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17116,14055]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_falcon_rush','hits',{"at":1932134,"views":[[1932133,0,0,0],[1932134,1,1,1],[1932493,1,1,1],[1932494,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="kez_falcon_rush" && r.at===1932134 && r.actor===6 && r.target===0);
   const expected={"key":"kez_falcon_rush","actor":6,"at":1932134,"target":0,"point":[15316,14758],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15317,14758]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_grappling_claw','hits',{"at":206067,"views":[[206066,0,0,0],[206067,1,1,1],[206426,1,1,1],[206427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="kez_grappling_claw" && r.at===206067 && r.actor===6 && r.target===3);
   const expected={"key":"kez_grappling_claw","actor":6,"at":206067,"target":3,"point":[16051,16162],"phase":0,"flash":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16052,16162]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_raptor_dance','casts',{"at":394000,"views":[[393999,0,0,0],[394000,1,1,1],[394066,1,1,1],[394067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="kez_raptor_dance" && r.cast===355 && r.actor===6);
   const expected={"key":"kez_raptor_dance","item":false,"actor":6,"point":[15381,15579],"aim":null,"origin":[15381,15579],"at":394000,"cast":355,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15382,15579]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_raptor_dance','hits',{"at":1586567,"views":[[1586566,0,0,0],[1586567,1,1,1],[1586771,1,1,1],[1586772,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="kez_raptor_dance" && r.at===1586567 && r.actor===6 && r.target===2);
   const expected={"key":"kez_raptor_dance","actor":6,"at":1586567,"target":2,"point":[13966,14681],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13967,14681]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_talon_toss','casts',{"at":594133,"views":[[594132,0,0,0],[594133,1,1,1],[594892,1,1,1],[594893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="kez_talon_toss" && r.cast===606 && r.actor===6);
   const expected={"key":"kez_talon_toss","item":false,"actor":6,"point":[21549.5223880597,9853.089552238805],"aim":[21499,9642],"origin":[21548,9847],"at":594133,"cast":606,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21549,9847]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_talon_toss','hits',{"at":594333,"views":[[594332,0,0,0],[594333,1,1,1],[594692,1,1,0],[594693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="kez_talon_toss" && r.at===594333 && r.actor===6 && r.target===1);
   const expected={"key":"kez_talon_toss","actor":6,"at":594333,"target":1,"point":[21188,9564],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21189,9564]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166749868':[
  ['kez_falcon_rush','badges',{"at":1829634,"views":[[1829633,0,0,0],[1829634,1,1,1],[1836166,1,1,1],[1836167,0,0,0]],"slot":9},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(9)||[]).filter(r=>r.key==="modifier_kez_falcon_rush");
   const status=statuses[9].find(s=>s.skill==="kez_falcon_rush" && s.kind==="modifier_kez_falcon_rush" && s.from===1829.634);
   assert.ok(status);
   const interval={"from":1829.634,"end":1836.167,"target":9,"expectedEnd":1836.1560003,"kind":"modifier_kez_falcon_rush","skill":"kez_falcon_rush","mask":15,"flags":0,"removed":1836.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kez_falcon_rush","skill":"kez_falcon_rush","rank":4,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_falcon_rush','casts',{"at":1829634,"views":[[1829633,0,0,0],[1829634,1,1,1],[1830393,1,1,1],[1830394,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="kez_falcon_rush" && r.cast===2123 && r.actor===9);
   const expected={"key":"kez_falcon_rush","item":false,"actor":9,"point":[10899.835820895523,12394.432835820895],"aim":null,"origin":[10911,12399],"at":1829634,"cast":2123,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10912,12399]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kez_grappling_claw','flights',{"at":643733,"views":[[643699,0,0,0],[643700,1,0,0],[643733,1,0,0],[643766,1,0,0],[643767,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="kez_grappling_claw" && r.cast===629 && r.handle===1073746340);
   const expected={"key":"kez_grappling_claw","actor":4,"target":8,"attack":false,"head":[9901,19632],"tail":[9906,19731],"cast":629,"handle":1073746340,"from":643700,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073746341}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
