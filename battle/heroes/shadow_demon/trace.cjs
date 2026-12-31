// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['shadow_demon_demonic_cleanse','badges',{"at":1040733,"views":[[1040732,0,0,0],[1040733,1,1,1],[1045732,1,1,1],[1045733,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_shadow_demon_cleanse");
   const status=statuses[5].find(s=>s.skill==="shadow_demon_demonic_cleanse" && s.kind==="modifier_shadow_demon_cleanse" && s.from===1040.733);
   assert.ok(status);
   const interval={"from":1040.733,"end":1045.733,"target":5,"expectedEnd":1045.733,"kind":"modifier_shadow_demon_cleanse","skill":"shadow_demon_demonic_cleanse","mask":15,"flags":0,"removed":1045.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_demon_cleanse","skill":"shadow_demon_demonic_cleanse","rank":4,"benefit":true,"detail":"sd-cleanse"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_demonic_purge','badges',{"at":1038200,"views":[[1038199,0,0,0],[1038200,1,1,1],[1043199,1,1,1],[1043200,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_shadow_demon_purge_slow");
   const status=statuses[0].find(s=>s.skill==="shadow_demon_demonic_purge" && s.kind==="modifier_shadow_demon_purge_slow" && s.from===1038.2);
   assert.ok(status);
   const interval={"from":1038.2,"end":1043.2,"target":0,"expectedEnd":1043.2,"kind":"modifier_shadow_demon_purge_slow","skill":"shadow_demon_demonic_purge","mask":15,"flags":0,"removed":1043.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_demon_purge_slow","skill":"shadow_demon_demonic_purge","rank":5,"benefit":false,"detail":"sd-purge"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_disruption','badges',{"at":1210533,"views":[[1210532,0,0,0],[1210533,1,1,1],[1213332,1,0,1],[1213333,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_shadow_demon_disruption");
   const status=statuses[1].find(s=>s.skill==="shadow_demon_disruption" && s.kind==="modifier_shadow_demon_disruption" && s.from===1210.533);
   assert.ok(status);
   const interval={"from":1210.533,"end":1213.333,"target":1,"expectedEnd":1213.283,"kind":"modifier_shadow_demon_disruption","skill":"shadow_demon_disruption","mask":15,"flags":0,"removed":1213.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_demon_disruption","skill":"shadow_demon_disruption","rank":1,"benefit":false,"detail":"sd-disrupt"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_disseminate','badges',{"at":698667,"views":[[698666,0,0,0],[698667,1,1,1],[704666,1,1,1],[704667,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_shadow_demon_disseminate");
   const status=statuses[0].find(s=>s.skill==="shadow_demon_disseminate" && s.kind==="modifier_shadow_demon_disseminate" && s.from===698.667);
   assert.ok(status);
   const interval={"from":698.667,"end":704.667,"target":0,"expectedEnd":704.667,"kind":"modifier_shadow_demon_disseminate","skill":"shadow_demon_disseminate","mask":15,"flags":0,"removed":704.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_demon_disseminate","skill":"shadow_demon_disseminate","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_shadow_poison','badges',{"at":523733,"views":[[523732,0,0,0],[523733,1,0,1],[533732,1,0,0],[533733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_shadow_demon_shadow_poison");
   const status=statuses[0].find(s=>s.skill==="shadow_demon_shadow_poison" && s.kind==="modifier_shadow_demon_shadow_poison" && s.from===523.733);
   assert.ok(status);
   const interval={"from":523.733,"end":533.733,"target":0,"expectedEnd":533.733,"kind":"modifier_shadow_demon_shadow_poison","skill":"shadow_demon_shadow_poison","mask":15,"flags":0,"removed":533.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_demon_shadow_poison","skill":"shadow_demon_shadow_poison","rank":5,"benefit":false,"detail":"sd-poison","count":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_shadow_poison','flights',{"at":72267,"views":[[71666,0,0,0],[71667,1,0,0],[72267,1,0,0],[72866,1,0,0],[72867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="shadow_demon_shadow_poison" && r.cast===46 && r.handle===325);
   const expected={"key":"shadow_demon_shadow_poison","actor":8,"target":-1,"attack":false,"head":[9577.1685,20327.339500000002],"tail":[9846.7683,20226.0481],"cone":[10251.168,20074.111,200,200],"cast":46,"handle":325,"from":71667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:326}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_demonic_cleanse','casts',{"at":1040733,"views":[[1040732,0,0,0],[1040733,1,1,1],[1041492,1,1,1],[1041493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_demon_demonic_cleanse" && r.cast===1417 && r.actor===8);
   const expected={"key":"shadow_demon_demonic_cleanse","item":false,"actor":8,"point":[18635,19655],"aim":[18781,20352],"origin":[18635,19655],"at":1040733,"cast":1417,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18636,19655]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_demonic_cleanse','hits',{"at":1045733,"views":[[1045732,0,0,0],[1045733,1,1,1],[1046092,1,1,1],[1046093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shadow_demon_demonic_cleanse" && r.at===1045733 && r.actor===8 && r.target===5);
   const expected={"key":"shadow_demon_demonic_cleanse","actor":8,"at":1045733,"target":5,"point":[17140,20144],"phase":0,"flash":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17141,20144]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_demonic_purge','casts',{"at":643667,"views":[[643666,0,0,0],[643667,1,1,1],[644426,1,1,1],[644427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_demon_demonic_purge" && r.cast===757 && r.actor===8);
   const expected={"key":"shadow_demon_demonic_purge","item":false,"actor":8,"point":[18046,16423],"aim":[17509,16734],"origin":[18046,16423],"at":643667,"cast":757,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18047,16423]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_demonic_purge','hits',{"at":648667,"views":[[648666,0,0,0],[648667,1,0,1],[649026,1,0,1],[649027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shadow_demon_demonic_purge" && r.at===648667 && r.actor===8 && r.target===1);
   const expected={"key":"shadow_demon_demonic_purge","actor":8,"at":648667,"target":1,"point":[17562,17165],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17563,17165]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_disruption','casts',{"at":1300,"views":[[1299,0,0,0],[1300,1,1,1],[2059,1,1,1],[2060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_demon_disruption" && r.cast===0 && r.actor===8);
   const expected={"key":"shadow_demon_disruption","item":false,"actor":8,"point":[14439.5,17765.5],"aim":[14784,17355],"origin":[14439,17761],"at":1300,"cast":0,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14440,17761]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_shadow_poison','casts',{"at":71633,"views":[[71632,0,0,0],[71633,1,1,1],[72392,1,1,1],[72393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_demon_shadow_poison" && r.cast===46 && r.actor===8);
   const expected={"key":"shadow_demon_shadow_poison","item":false,"actor":8,"point":[10233.014925373134,20074.567164179105],"aim":null,"origin":[10232,20070],"at":71633,"cast":46,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10233,20070]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_shadow_poison','hits',{"at":71767,"views":[[71766,0,0,0],[71767,1,1,1],[72126,1,1,1],[72127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shadow_demon_shadow_poison" && r.at===71767 && r.actor===8 && r.target===4);
   const expected={"key":"shadow_demon_shadow_poison","actor":8,"at":71767,"target":4,"point":[9949,20299],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9950,20299]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_demon_shadow_poison_release','casts',{"at":266800,"views":[[266799,0,0,0],[266800,1,1,1],[267559,1,0,1],[267560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_demon_shadow_poison_release" && r.cast===223 && r.actor===8);
   const expected={"key":"shadow_demon_shadow_poison_release","item":false,"actor":8,"point":[10743,20959],"aim":null,"origin":[10743,20959],"at":266800,"cast":223,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10744,20959]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
