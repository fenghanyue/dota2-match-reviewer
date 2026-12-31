// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['tidehunter_anchor_smash','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tidehunter_anchor_smash" && r.cast===20 && r.owner===7995715);
   const expected={"key":"tidehunter_anchor_smash","actor":8,"cast":20,"owner":7995715,"point":[22357.344,11137.625],"radius":375,"impact":true,"phase":0,"from":61467};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(61467);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:376}),assert.AssertionError);
   const views=[[61466,0,0,0],[61467,1,1,1],[61741,1,1,1],[61742,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_dead_in_the_water','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tidehunter_dead_in_the_water" && r.cast===1495 && r.handle===1073753273);
   const expected={"key":"tidehunter_dead_in_the_water","actor":8,"target":0,"attack":false,"head":[17498.93233082707,17400.24060150376],"tail":[17453,17561],"cast":1495,"handle":1073753273,"from":1602933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(1603100);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073753274}),assert.AssertionError);
   const views=[[1602932,0,0,0],[1602933,1,0,0],[1603100,1,0,1],[1603266,1,0,1],[1603267,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_gush','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tidehunter_gush" && r.cast===34 && r.handle===1073742290);
   const expected={"key":"tidehunter_gush","actor":8,"target":2,"attack":false,"head":[22247.850746268658,12190.731343283582],"tail":[22426,11959],"cast":34,"handle":1073742290,"from":92933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(93050);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742291}),assert.AssertionError);
   const views=[[92932,0,0,0],[92933,1,0,1],[93050,1,0,1],[93166,1,0,1],[93167,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_kraken_shell','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_tidehunter_kraken_shell_boost");
   const status=statuses[8].find(s=>s.skill==="tidehunter_kraken_shell" && s.kind==="modifier_tidehunter_kraken_shell_boost" && s.from===349);
   assert.ok(status);
   const interval={"from":349,"end":353,"target":8,"expectedEnd":353,"kind":"modifier_tidehunter_kraken_shell_boost","skill":"tidehunter_kraken_shell","mask":15,"flags":0,"removed":353};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tidehunter_kraken_shell_boost","skill":"tidehunter_kraken_shell","rank":4,"benefit":true,"detail":"tide-kraken"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(349000);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[348999,0,0,0],[349000,1,1,1],[352999,1,1,1],[353000,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_leviathans_catch','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(8,ms/1000,side).filter(r=>r.key==="tidehunter_leviathans_catch");
   const expected={"key":"tidehunter_leviathans_catch"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(78000);
   assert.ok(innate);
   verify(innate);
   const first={"serial":371,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[77999,1,0,1],[78000,1,0,1],[253999,1,0,1],[254000,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_ravage','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tidehunter_ravage" && r.cast===445 && r.owner===7995715);
   const expected={"key":"tidehunter_ravage","actor":8,"cast":445,"owner":7995715,"point":[22697.145,13472.721],"radius":1250,"warning":false,"shape":1,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":1724,"from":635267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(635267);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1251}),assert.AssertionError);
   const views=[[635266,0,0,0],[635267,1,1,1],[636990,1,1,1],[636991,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_ravage','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tidehunter_ravage");
   const status=statuses[0].find(s=>s.skill==="tidehunter_ravage" && s.kind==="modifier_tidehunter_ravage" && s.from===635.267);
   assert.ok(status);
   const interval={"from":635.267,"end":637.267,"target":0,"expectedEnd":637.267,"kind":"modifier_tidehunter_ravage","skill":"tidehunter_ravage","mask":15,"flags":1,"removed":637.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tidehunter_ravage","skill":"tidehunter_ravage","rank":1,"benefit":false,"detail":"tide-ravage"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(635267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[635266,0,0,0],[635267,1,1,1],[637266,1,1,1],[637267,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
