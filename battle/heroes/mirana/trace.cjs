// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['mirana_arrow','badges',{"at":8200,"views":[[8199,0,0,0],[8200,1,1,1],[9066,1,1,1],[9067,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="mirana_arrow" && s.kind==="modifier_stunned" && s.from===8.2);
   assert.ok(status);
   const interval={"from":8.2,"end":9.067,"target":5,"expectedEnd":9.054201599999999,"kind":"modifier_stunned","skill":"mirana_arrow","mask":15,"flags":0,"removed":9.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"mirana_arrow","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mirana_arrow','flights',{"at":8000,"views":[[7799,0,0,0],[7800,1,0,0],[8000,1,0,0],[8199,1,0,0],[8200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="mirana_arrow" && r.cast===0 && r.handle===13);
   const expected={"key":"mirana_arrow","actor":2,"target":-1,"attack":false,"head":[18063.5196,14607.393654],"tail":[17888.295,14566.207],"cone":[17888.295,14566.207,115,115],"cast":0,"handle":13,"from":7800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:14}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mirana_invis','badges',{"at":853667,"views":[[853666,0,0,0],[853667,1,1,1],[871666,1,1,0],[871667,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_mirana_moonlight_shadow");
   const status=statuses[0].find(s=>s.skill==="mirana_invis" && s.kind==="modifier_mirana_moonlight_shadow" && s.from===853.667);
   assert.ok(status);
   const interval={"from":853.667,"end":871.667,"target":0,"expectedEnd":871.667,"kind":"modifier_mirana_moonlight_shadow","skill":"mirana_invis","mask":15,"flags":0,"removed":871.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_mirana_moonlight_shadow","skill":"mirana_invis","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mirana_leap','badges',{"at":166067,"views":[[166066,0,0,0],[166067,1,1,1],[171066,1,1,1],[171067,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_mirana_leap_buff");
   const status=statuses[2].find(s=>s.skill==="mirana_leap" && s.kind==="modifier_mirana_leap_buff" && s.from===166.067);
   assert.ok(status);
   const interval={"from":166.067,"end":171.067,"target":2,"expectedEnd":171.067,"kind":"modifier_mirana_leap_buff","skill":"mirana_leap","mask":15,"flags":0,"removed":171.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_mirana_leap_buff","skill":"mirana_leap","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mirana_leap','moves',{"at":166533,"views":[[166066,0,0,0],[166067,1,1,0],[166532,1,1,0],[166533,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="mirana_leap" && r.cast===119 && r.actor===2);
   const expected={"key":"mirana_leap","cast":119,"origin":[21839,12587],"dest":[21856,11928],"actor":2,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[21840,12587]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mirana_arrow','casts',{"at":7767,"views":[[7766,0,0,0],[7767,1,1,1],[8526,1,1,1],[8527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="mirana_arrow" && r.cast===0 && r.actor===2);
   const expected={"key":"mirana_arrow","item":false,"actor":2,"point":[17888,14566],"aim":null,"origin":[17888,14566],"at":7767,"cast":0,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17889,14566]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mirana_arrow','hits',{"at":8200,"views":[[8199,0,0,0],[8200,1,1,1],[8559,1,1,1],[8560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="mirana_arrow" && r.at===8200 && r.actor===2 && r.target===5);
   const expected={"key":"mirana_arrow","actor":2,"at":8200,"target":5,"point":[18417,14728],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18418,14728]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['mirana_leap','casts',{"at":166067,"views":[[166066,0,0,0],[166067,1,1,1],[166826,1,1,1],[166827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="mirana_leap" && r.cast===119 && r.actor===2);
   const expected={"key":"mirana_leap","item":false,"actor":2,"point":[21841,12534],"aim":null,"origin":[21841,12534],"at":166067,"cast":119,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21842,12534]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
