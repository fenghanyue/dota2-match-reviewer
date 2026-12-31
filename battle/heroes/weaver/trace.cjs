// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['weaver_shukuchi','badges',{"at":3667,"views":[[3666,0,0,0],[3667,1,1,0],[7332,1,1,0],[7333,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_weaver_shukuchi");
   const status=statuses[4].find(s=>s.skill==="weaver_shukuchi" && s.kind==="modifier_weaver_shukuchi" && s.from===3.667);
   assert.ok(status);
   const interval={"from":3.667,"end":7.333,"target":4,"expectedEnd":7.333,"kind":"modifier_weaver_shukuchi","skill":"weaver_shukuchi","mask":13,"flags":0,"removed":7.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_weaver_shukuchi","skill":"weaver_shukuchi","rank":4,"benefit":true,"detail":"weaver-shukuchi"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['weaver_shukuchi','casts',{"at":3333,"views":[[3332,0,0,0],[3333,1,1,0],[4092,1,1,0],[4093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="weaver_shukuchi" && r.cast===2 && r.actor===4);
   const expected={"key":"weaver_shukuchi","item":false,"actor":4,"point":[16690,14117],"aim":null,"origin":[16690,14117],"at":3333,"cast":2,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16691,14117]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['weaver_shukuchi','hits',{"at":68500,"views":[[68499,0,0,0],[68500,1,1,0],[68859,1,1,0],[68860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="weaver_shukuchi" && r.at===68500 && r.actor===4 && r.target===7);
   const expected={"key":"weaver_shukuchi","actor":4,"at":68500,"target":7,"point":[22368,11357],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22369,11357]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['weaver_the_swarm','casts',{"at":260867,"views":[[260866,0,0,0],[260867,1,1,1],[261626,1,1,0],[261627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="weaver_the_swarm" && r.cast===193 && r.actor===4);
   const expected={"key":"weaver_the_swarm","item":false,"actor":4,"point":[23003,13133],"aim":null,"origin":[23003,13133],"at":260867,"cast":193,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23004,13133]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['weaver_time_lapse','casts',{"at":547367,"views":[[547366,0,0,0],[547367,1,1,0],[548126,1,1,0],[548127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="weaver_time_lapse" && r.cast===497 && r.actor===4);
   const expected={"key":"weaver_time_lapse","item":false,"actor":4,"point":[13216,16352],"aim":null,"origin":[13296,16294],"at":547367,"cast":497,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13297,16294]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['weaver_the_swarm','badges',{"at":1505267,"views":[[1505266,0,0,0],[1505267,1,1,1],[1505766,1,1,1],[1505767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_weaver_swarm_debuff");
   const status=statuses[0].find(s=>s.skill==="weaver_the_swarm" && s.kind==="modifier_weaver_swarm_debuff" && s.from===1505.267);
   assert.ok(status);
   const interval={"from":1505.267,"end":1505.767,"target":0,"expectedEnd":null,"kind":"modifier_weaver_swarm_debuff","skill":"weaver_the_swarm","mask":15,"flags":0,"removed":1505.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_weaver_swarm_debuff","skill":"weaver_the_swarm","rank":5,"benefit":false,"detail":"weaver-swarm"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['weaver_the_swarm','flights',{"at":160666,"views":[[160599,0,0,0],[160600,1,0,0],[160666,1,0,1],[160732,1,0,1],[160733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="weaver_the_swarm" && r.cast===109 && r.handle===930);
   const expected={"key":"weaver_the_swarm","actor":5,"target":-1,"attack":false,"head":[10212.17006302,21250.759034400002],"tail":[10178.005,21286.578],"cast":109,"handle":930,"from":160600,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:931}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['weaver_threads_of_fate','innates',{"at":42867,"views":[[42866,1,0,1],[42867,1,0,1],[43866,1,0,1],[43867,1,0,1]],"slot":5},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(5,ms/1000,side).filter(r=>r.key==="weaver_threads_of_fate");
   const expected={"key":"weaver_threads_of_fate"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":349,"at":42.867,"count":10};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['weaver_time_lapse','moves',{"at":551800,"views":[[551799,0,0,0],[551800,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="weaver_time_lapse" && r.cast===545 && r.actor===5);
   const expected={"key":"weaver_time_lapse","cast":545,"origin":[10667,21137],"dest":[10396,21832],"actor":5,"ended":true,"ally":false,"at":551800,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[10668,21137]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
