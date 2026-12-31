// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['phantom_assassin_blur','badges',{"at":85300,"views":[[85299,0,0,0],[85300,1,0,1],[99099,1,0,1],[99100,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_phantom_assassin_blurred");
   const status=statuses[5].find(s=>s.skill==="phantom_assassin_blur" && s.kind==="modifier_phantom_assassin_blurred" && s.from===85.3);
   assert.ok(status);
   const interval={"from":85.3,"end":99.1,"target":5,"expectedEnd":null,"kind":"modifier_phantom_assassin_blurred","skill":"phantom_assassin_blur","mask":15,"flags":0,"removed":99.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_phantom_assassin_blurred","skill":"phantom_assassin_blur","detail":"pa-blur","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_assassin_phantom_strike','moves',{"at":136000,"views":[[135999,0,0,0],[136000,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="phantom_assassin_phantom_strike" && r.cast===258 && r.actor===5);
   const expected={"key":"phantom_assassin_phantom_strike","actor":5,"cast":258,"origin":[11698,22483],"dest":[11206,22138]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[11699,22483]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_assassin_stifling_dagger','badges',{"at":903367,"views":[[903366,0,0,0],[903367,1,1,1],[906066,1,1,1],[906067,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_phantom_assassin_stiflingdagger");
   const status=statuses[0].find(s=>s.skill==="phantom_assassin_stifling_dagger" && s.kind==="modifier_phantom_assassin_stiflingdagger" && s.from===903.367);
   assert.ok(status);
   const interval={"from":903.367,"end":906.067,"target":0,"expectedEnd":906.067,"kind":"modifier_phantom_assassin_stiflingdagger","skill":"phantom_assassin_stifling_dagger","mask":15,"flags":0,"removed":906.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_phantom_assassin_stiflingdagger","skill":"phantom_assassin_stifling_dagger","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_assassin_stifling_dagger','flights',{"at":45550,"views":[[45399,0,0,0],[45400,1,0,1],[45550,1,0,1],[45699,1,0,1],[45700,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="phantom_assassin_stifling_dagger" && r.cast===14 && r.handle===1073741933);
   const expected={"key":"phantom_assassin_stifling_dagger","actor":5,"target":3,"attack":false,"head":[10390.77,21307.11],"tail":[10568,21339],"cast":14,"handle":1073741933,"from":45400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741934}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_assassin_stifling_dagger','hits',{"at":45700,"views":[[45699,0,0,0],[45700,1,1,1],[46059,1,1,1],[46060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="phantom_assassin_stifling_dagger" && r.at===45700 && r.actor===5 && r.target===3);
   const expected={"key":"phantom_assassin_stifling_dagger","actor":5,"at":45700,"target":3,"handle":8799619,"point":[10092,21325],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10093,21325]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249957':[
  ['phantom_assassin_fan_of_knives','badges',{"at":3832333,"views":[[3832332,0,0,0],[3832333,1,1,1],[3836332,1,1,1],[3836333,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_phantom_assassin_fan_of_knives");
   const status=statuses[2].find(s=>s.skill==="phantom_assassin_fan_of_knives" && s.kind==="modifier_phantom_assassin_fan_of_knives" && s.from===3832.333);
   assert.ok(status);
   const interval={"from":3832.333,"end":3836.333,"target":2,"expectedEnd":3836.333,"kind":"modifier_phantom_assassin_fan_of_knives","skill":"phantom_assassin_fan_of_knives","mask":15,"flags":0,"removed":3836.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_phantom_assassin_fan_of_knives","skill":"phantom_assassin_fan_of_knives","rank":2,"detail":"pa-break"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_assassin_fan_of_knives','hits',{"at":3311300,"views":[[3311299,0,0,0],[3311300,1,1,1],[3311659,1,1,1],[3311660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="phantom_assassin_fan_of_knives" && r.at===3311300 && r.actor===6 && r.target===2);
   const expected={"key":"phantom_assassin_fan_of_knives","actor":6,"at":3311300,"target":2,"point":[20855,20737],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20856,20737]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
