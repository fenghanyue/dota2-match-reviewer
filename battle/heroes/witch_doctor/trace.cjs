// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522960':[
  ['witch_doctor_maledict','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_maledict" && r.cast===-1 && r.handle===1073754774);
   const expected={"key":"witch_doctor_maledict","actor":-1,"target":0,"attack":false,"head":[10425.458646616542,12656.481203007519],"tail":[10485.65671641791,12864.373134328358],"cast":-1,"handle":1073754774,"from":2064667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(2065017);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073754775}),assert.AssertionError);
   const views=[[2064666,0,0,0],[2064667,1,0,0],[2065017,1,0,0],[2065366,1,0,0],[2065367,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['witch_doctor_death_ward','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="witch_doctor_death_ward" && r.cast===662);
   const expected={"key":"witch_doctor_death_ward","actor":4,"cast":662,"dest":null,"elapsed":1433,"normal":8000,"remaining":6567};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(556900);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1434}),assert.AssertionError);
   const views=[[555466,0,0,0],[555467,1,1,1],[556900,1,1,1],[558332,1,1,1],[558333,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_death_ward','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_death_ward" && r.cast===662 && r.handle===1073745544);
   const expected={"key":"witch_doctor_death_ward","actor":4,"target":8,"attack":false,"head":[11820,21101.42],"tail":[11853,21044],"cast":662,"handle":1073745544,"from":555667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(555733);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745545}),assert.AssertionError);
   const views=[[555666,0,0,0],[555667,1,0,0],[555733,1,0,0],[555799,1,0,0],[555800,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_maledict','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="witch_doctor_maledict" && r.cast===19 && r.owner===0);
   const expected={"key":"witch_doctor_maledict","actor":4,"cast":19,"owner":0,"point":[11258.586,20429.576],"radius":200,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(55067);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:201}),assert.AssertionError);
   const views=[[55066,0,0,0],[55067,1,1,0],[55341,1,1,0],[55342,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_maledict','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_maledict");
   const status=statuses[5].find(s=>s.skill==="witch_doctor_maledict" && s.kind==="modifier_maledict" && s.from===1149.467);
   assert.ok(status);
   const interval={"from":1149.467,"end":1153.4,"target":5,"expectedEnd":1161.467,"kind":"modifier_maledict","skill":"witch_doctor_maledict","mask":15,"flags":0,"removed":1153.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_maledict","skill":"witch_doctor_maledict","rank":5,"benefit":false,"detail":"maledict"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1149467);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1149466,0,0,0],[1149467,1,1,1],[1153399,1,1,0],[1153400,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_paralyzing_cask','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="witch_doctor_paralyzing_cask" && s.kind==="modifier_stunned" && s.from===1149.4);
   assert.ok(status);
   const interval={"from":1149.4,"end":1150.2,"target":5,"expectedEnd":1150.167,"kind":"modifier_stunned","skill":"witch_doctor_paralyzing_cask","mask":15,"flags":0,"removed":1150.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"witch_doctor_paralyzing_cask","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1149400);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1149399,0,0,0],[1149400,1,1,1],[1150199,2,2,2],[1150200,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_paralyzing_cask','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_paralyzing_cask" && r.cast===49 && r.handle===1073742322);
   const expected={"key":"witch_doctor_paralyzing_cask","actor":4,"target":9,"attack":false,"head":[10610.955223880597,21811.805970149253],"tail":[10606.285714285714,21595.85714285714],"cast":49,"handle":1073742322,"from":98400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(98766);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742323}),assert.AssertionError);
   const views=[[98399,0,0,0],[98400,1,0,0],[98766,1,0,0],[99132,1,0,0],[99133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_voodoo_restoration','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_voodoo_restoration_heal");
   const status=statuses[0].find(s=>s.skill==="witch_doctor_voodoo_restoration" && s.kind==="modifier_voodoo_restoration_heal" && s.from===1613.833 && s.auraSerial===124305);
   assert.ok(status);
   const interval={"from":1613.833,"end":1620.767,"target":0,"expectedEnd":1614.333,"kind":"modifier_voodoo_restoration_heal","skill":"witch_doctor_voodoo_restoration","mask":15,"flags":8,"removed":1620.767,"auraSerial":124305};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_voodoo_restoration_heal","skill":"witch_doctor_voodoo_restoration","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1613833);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1613832,0,0,0],[1613833,1,1,1],[1620766,1,1,1],[1620767,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_voodoo_switcheroo','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_voodoo_switcheroo" && r.cast===1648 && r.handle===1073750095);
   const expected={"key":"witch_doctor_voodoo_switcheroo","actor":4,"target":5,"attack":false,"head":[16929,20955],"tail":[16884,21080],"cast":1648,"handle":1073750095,"from":1153200,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(1153333);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073750096}),assert.AssertionError);
   const views=[[1153199,0,0,0],[1153200,1,0,0],[1153333,1,0,0],[1153466,1,0,0],[1153467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
