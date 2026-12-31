// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249993':[
  ['witch_doctor_maledict','casts',{"at":98067,"views":[[98066,0,0,0],[98067,1,1,1],[98826,1,1,1],[98827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="witch_doctor_maledict" && r.cast===56 && r.actor===1);
   const expected={"key":"witch_doctor_maledict","item":false,"actor":1,"point":[11516,20732],"aim":null,"origin":[11516,20732],"at":98067,"cast":56,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11517,20732]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_paralyzing_cask','casts',{"at":55933,"views":[[55932,0,0,0],[55933,1,1,1],[56692,1,1,1],[56693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="witch_doctor_paralyzing_cask" && r.cast===19 && r.actor===1);
   const expected={"key":"witch_doctor_paralyzing_cask","item":false,"actor":1,"point":[10389,21030],"aim":[10107,21677],"origin":[10389,21030],"at":55933,"cast":19,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10390,21030]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_paralyzing_cask','hits',{"at":56500,"views":[[56499,0,0,0],[56500,1,1,1],[56859,1,1,1],[56860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="witch_doctor_paralyzing_cask" && r.at===56500 && r.actor===1 && r.target===6);
   const expected={"key":"witch_doctor_paralyzing_cask","actor":1,"at":56500,"target":6,"point":[10269,21689],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10270,21689]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_voodoo_restoration','casts',{"at":196167,"views":[[196166,0,0,0],[196167,1,1,1],[196926,1,1,1],[196927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="witch_doctor_voodoo_restoration" && r.cast===119 && r.actor===1);
   const expected={"key":"witch_doctor_voodoo_restoration","item":false,"actor":1,"point":[10301.45112781955,18209.571428571428],"aim":null,"origin":[10308,18200],"at":196167,"cast":119,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10309,18200]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522960':[
  ['witch_doctor_maledict','flights',{"at":2065017,"views":[[2064666,0,0,0],[2064667,1,0,0],[2065017,1,0,0],[2065366,1,0,0],[2065367,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_maledict" && r.cast===-1 && r.handle===1073754774);
   const expected={"key":"witch_doctor_maledict","actor":-1,"target":0,"attack":false,"head":[10425.458646616542,12656.481203007519],"tail":[10485.65671641791,12864.373134328358],"cast":-1,"handle":1073754774,"from":2064667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073754775}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166599963':[
  ['witch_doctor_death_ward','hits',{"at":2093300,"views":[[2093299,0,0,0],[2093300,1,0,0],[2093659,1,0,0],[2093660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="witch_doctor_death_ward" && r.at===2093300 && r.actor===-1 && r.target===8);
   const expected={"key":"witch_doctor_death_ward","actor":-1,"at":2093300,"target":8,"point":[22640,12809],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22641,12809]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['witch_doctor_death_ward','channels',{"at":556900,"views":[[555466,0,0,0],[555467,1,1,1],[556900,1,1,1],[558332,1,1,1],[558333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="witch_doctor_death_ward" && r.cast===662);
   const expected={"key":"witch_doctor_death_ward","actor":4,"cast":662,"dest":null,"elapsed":1433,"normal":8000,"remaining":6567};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1434}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_death_ward','flights',{"at":555733,"views":[[555666,0,0,0],[555667,1,0,0],[555733,1,0,0],[555799,1,0,0],[555800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_death_ward" && r.cast===662 && r.handle===1073745544);
   const expected={"key":"witch_doctor_death_ward","actor":4,"target":8,"attack":false,"head":[11820,21101.42],"tail":[11853,21044],"cast":662,"handle":1073745544,"from":555667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745545}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_maledict','areas',{"at":55067,"views":[[55066,0,0,0],[55067,1,1,0],[55341,1,1,0],[55342,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="witch_doctor_maledict" && r.cast===19 && r.owner===0);
   const expected={"key":"witch_doctor_maledict","actor":4,"cast":19,"owner":0,"point":[11258.586,20429.576],"radius":200,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:201}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_maledict','badges',{"at":1149467,"views":[[1149466,0,0,0],[1149467,1,1,1],[1153399,1,1,0],[1153400,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_maledict");
   const status=statuses[5].find(s=>s.skill==="witch_doctor_maledict" && s.kind==="modifier_maledict" && s.from===1149.467);
   assert.ok(status);
   const interval={"from":1149.467,"end":1153.4,"target":5,"expectedEnd":1161.467,"kind":"modifier_maledict","skill":"witch_doctor_maledict","mask":15,"flags":0,"removed":1153.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_maledict","skill":"witch_doctor_maledict","rank":5,"benefit":false,"detail":"maledict"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_paralyzing_cask','badges',{"at":1149400,"views":[[1149399,0,0,0],[1149400,1,1,1],[1150199,2,2,2],[1150200,1,1,1]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="witch_doctor_paralyzing_cask" && s.kind==="modifier_stunned" && s.from===1149.4);
   assert.ok(status);
   const interval={"from":1149.4,"end":1150.2,"target":5,"expectedEnd":1150.167,"kind":"modifier_stunned","skill":"witch_doctor_paralyzing_cask","mask":15,"flags":0,"removed":1150.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"witch_doctor_paralyzing_cask","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_paralyzing_cask','flights',{"at":98766,"views":[[98399,0,0,0],[98400,1,0,0],[98766,1,0,0],[99132,1,0,0],[99133,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_paralyzing_cask" && r.cast===49 && r.handle===1073742322);
   const expected={"key":"witch_doctor_paralyzing_cask","actor":4,"target":9,"attack":false,"head":[10610.955223880597,21811.805970149253],"tail":[10606.285714285714,21595.85714285714],"cast":49,"handle":1073742322,"from":98400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742323}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_voodoo_restoration','badges',{"at":1613833,"views":[[1613832,0,0,0],[1613833,1,1,1],[1620766,1,1,1],[1620767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_voodoo_restoration_heal");
   const status=statuses[0].find(s=>s.skill==="witch_doctor_voodoo_restoration" && s.kind==="modifier_voodoo_restoration_heal" && s.from===1613.833 && s.auraSerial===124305);
   assert.ok(status);
   const interval={"from":1613.833,"end":1620.767,"target":0,"expectedEnd":1614.333,"kind":"modifier_voodoo_restoration_heal","skill":"witch_doctor_voodoo_restoration","mask":15,"flags":8,"removed":1620.767,"auraSerial":124305};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_voodoo_restoration_heal","skill":"witch_doctor_voodoo_restoration","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['witch_doctor_voodoo_switcheroo','flights',{"at":1153333,"views":[[1153199,0,0,0],[1153200,1,0,0],[1153333,1,0,0],[1153466,1,0,0],[1153467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="witch_doctor_voodoo_switcheroo" && r.cast===1648 && r.handle===1073750095);
   const expected={"key":"witch_doctor_voodoo_switcheroo","actor":4,"target":5,"attack":false,"head":[16929,20955],"tail":[16884,21080],"cast":1648,"handle":1073750095,"from":1153200,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073750096}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
