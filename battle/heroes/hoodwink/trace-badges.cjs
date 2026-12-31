// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['hoodwink_hunters_boomerang','badges',{"at":1666267,"views":[[1666266,0,0,0],[1666267,1,1,1],[1672266,1,1,1],[1672267,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_hoodwink_hunters_mark");
   const status=statuses[3].find(s=>s.skill==="hoodwink_hunters_boomerang" && s.kind==="modifier_hoodwink_hunters_mark" && s.from===1666.267);
   assert.ok(status);
   const interval={"from":1666.267,"end":1672.267,"target":3,"expectedEnd":1672.267,"kind":"modifier_hoodwink_hunters_mark","skill":"hoodwink_hunters_boomerang","mask":15,"flags":0,"removed":1672.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_hoodwink_hunters_mark","skill":"hoodwink_hunters_boomerang","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['hoodwink_acorn_shot','badges',{"at":188300,"views":[[188299,0,0,0],[188300,1,1,1],[188599,1,0,1],[188600,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_hoodwink_acorn_shot_slow");
   const status=statuses[5].find(s=>s.skill==="hoodwink_acorn_shot" && s.kind==="modifier_hoodwink_acorn_shot_slow" && s.from===188.3);
   assert.ok(status);
   const interval={"from":188.3,"end":188.6,"target":5,"expectedEnd":188.60000000000002,"kind":"modifier_hoodwink_acorn_shot_slow","skill":"hoodwink_acorn_shot","mask":15,"flags":0,"removed":188.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_hoodwink_acorn_shot_slow","skill":"hoodwink_acorn_shot","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_bushwhack','badges',{"at":134700,"views":[[134699,0,0,0],[134700,1,1,1],[136099,1,1,1],[136100,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_hoodwink_bushwhack_trap");
   const status=statuses[5].find(s=>s.skill==="hoodwink_bushwhack" && s.kind==="modifier_hoodwink_bushwhack_trap" && s.from===134.7);
   assert.ok(status);
   const interval={"from":134.7,"end":136.1,"target":5,"expectedEnd":136.1,"kind":"modifier_hoodwink_bushwhack_trap","skill":"hoodwink_bushwhack","mask":15,"flags":0,"removed":136.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_hoodwink_bushwhack_trap","skill":"hoodwink_bushwhack","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_scurry','badges',{"at":501767,"views":[[501766,0,0,0],[501767,1,1,1],[505266,1,1,1],[505267,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_hoodwink_scurry_active");
   const status=statuses[1].find(s=>s.skill==="hoodwink_scurry" && s.kind==="modifier_hoodwink_scurry_active" && s.from===501.767);
   assert.ok(status);
   const interval={"from":501.767,"end":505.267,"target":1,"expectedEnd":505.267,"kind":"modifier_hoodwink_scurry_active","skill":"hoodwink_scurry","mask":15,"flags":0,"removed":505.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_hoodwink_scurry_active","skill":"hoodwink_scurry","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_sharpshooter','badges',{"at":862033,"views":[[862032,0,0,0],[862033,1,1,1],[867032,1,1,0],[867033,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_hoodwink_sharpshooter_windup");
   const status=statuses[1].find(s=>s.skill==="hoodwink_sharpshooter" && s.kind==="modifier_hoodwink_sharpshooter_windup" && s.from===862.033);
   assert.ok(status);
   const interval={"from":862.033,"end":867.033,"target":1,"expectedEnd":867.033,"kind":"modifier_hoodwink_sharpshooter_windup","skill":"hoodwink_sharpshooter","mask":15,"flags":16,"removed":867.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_hoodwink_sharpshooter_windup","skill":"hoodwink_sharpshooter","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
