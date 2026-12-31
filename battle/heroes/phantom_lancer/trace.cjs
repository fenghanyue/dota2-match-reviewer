// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['phantom_lancer_juxtapose','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_phantom_lancer_juxtapose_invisibility");
   const status=statuses[3].find(s=>s.skill==="phantom_lancer_juxtapose" && s.kind==="modifier_phantom_lancer_juxtapose_invisibility" && s.from===3481.467);
   assert.ok(status);
   const interval={"from":3481.467,"end":3489.467,"target":3,"expectedEnd":3489.467,"kind":"modifier_phantom_lancer_juxtapose_invisibility","skill":"phantom_lancer_juxtapose","mask":5,"flags":0,"removed":3489.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"skill":"phantom_lancer_juxtapose","key":"modifier_phantom_lancer_juxtapose_invisibility","detail":"pl-invisible","rank":4};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(3481467);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[3481466,0,0,0],[3481467,1,1,0],[3489466,1,1,0],[3489467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_lancer_spirit_lance','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_phantom_lancer_spirit_lance");
   const status=statuses[5].find(s=>s.skill==="phantom_lancer_spirit_lance" && s.kind==="modifier_phantom_lancer_spirit_lance" && s.from===1298.667);
   assert.ok(status);
   const interval={"from":1298.667,"end":1301.667,"target":5,"expectedEnd":1301.667,"kind":"modifier_phantom_lancer_spirit_lance","skill":"phantom_lancer_spirit_lance","mask":15,"flags":0,"removed":1301.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_phantom_lancer_spirit_lance","skill":"phantom_lancer_spirit_lance","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1298667);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1298666,0,0,0],[1298667,1,0,0],[1301666,1,0,0],[1301667,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_lancer_spirit_lance','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="phantom_lancer_spirit_lance" && r.cast===6 && r.handle===1073741834);
   const expected={"key":"phantom_lancer_spirit_lance","actor":3,"target":9,"attack":false,"head":[17145,11672],"tail":[17147,11639],"cast":6,"handle":1073741834,"from":4267,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(4300);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741835}),assert.AssertionError);
   const views=[[4266,0,0,0],[4267,1,1,0],[4300,1,1,0],[4332,1,1,0],[4333,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
