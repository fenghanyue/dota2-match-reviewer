// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['troll_warlord_berserkers_rage','badges',{"at":1128700,"views":[[1128699,0,0,0],[1128700,1,1,1],[1129899,1,1,1],[1129900,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_troll_warlord_berserkers_rage_maim");
   const status=statuses[7].find(s=>s.skill==="troll_warlord_berserkers_rage" && s.kind==="modifier_troll_warlord_berserkers_rage_maim" && s.from===1128.7);
   assert.ok(status);
   const interval={"from":1128.7,"end":1129.9,"target":7,"expectedEnd":1129.9,"kind":"modifier_troll_warlord_berserkers_rage_maim","skill":"troll_warlord_berserkers_rage","mask":15,"flags":0,"removed":1129.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_troll_warlord_berserkers_rage_maim","skill":"troll_warlord_berserkers_rage","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_berserkers_rage','flights',{"at":337816,"views":[[337799,0,0,0],[337800,1,0,0],[337816,1,0,0],[337832,1,0,0],[337833,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="troll_warlord_berserkers_rage" && r.cast===-1 && r.handle===1073744240);
   const expected={"key":"troll_warlord_berserkers_rage","actor":4,"target":-1,"attack":false,"head":[22237.909090909092,11050.545454545454],"tail":[22219,11036],"cast":-1,"handle":1073744240,"from":337800,"targetHandle":11240192};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073744241}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_switch_stance','badges',{"at":29967,"views":[[29966,0,0,0],[29967,1,1,0],[30466,1,1,0],[30467,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_troll_warlord_melee");
   const status=statuses[4].find(s=>s.skill==="troll_warlord_switch_stance" && s.kind==="modifier_troll_warlord_melee" && s.from===29.967 && s.switchSerial===4223);
   assert.ok(status);
   const interval={"from":29.967,"end":30.467,"target":4,"kind":"modifier_troll_warlord_melee","skill":"troll_warlord_switch_stance","mask":0,"flags":0,"switchSerial":4223};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_troll_warlord_melee","skill":"troll_warlord_switch_stance","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_melee','areas',{"at":110333,"views":[[110332,0,0,0],[110333,1,1,1],[113332,1,1,1],[113333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="troll_warlord_whirling_axes_melee" && r.cast===39 && r.owner===13338046);
   const expected={"key":"troll_warlord_whirling_axes_melee","actor":4,"cast":39,"owner":13338046,"point":[22953.052631578947,12272.593984962406],"radius":450,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":110333};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:451}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_melee','badges',{"at":1905400,"views":[[1905399,0,0,0],[1905400,1,1,1],[1912899,1,1,1],[1912900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_troll_warlord_whirling_axes_blind");
   const status=statuses[5].find(s=>s.skill==="troll_warlord_whirling_axes_melee" && s.kind==="modifier_troll_warlord_whirling_axes_blind" && s.from===1905.4);
   assert.ok(status);
   const interval={"from":1905.4,"end":1912.9,"target":5,"expectedEnd":1912.9,"kind":"modifier_troll_warlord_whirling_axes_blind","skill":"troll_warlord_whirling_axes_melee","mask":15,"flags":0,"removed":1912.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_troll_warlord_whirling_axes_blind","skill":"troll_warlord_whirling_axes_melee","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_ranged','badges',{"at":733800,"views":[[733799,0,0,0],[733800,1,1,1],[736799,1,1,1],[736800,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_troll_warlord_whirling_axes_slow");
   const status=statuses[7].find(s=>s.skill==="troll_warlord_whirling_axes_ranged" && s.kind==="modifier_troll_warlord_whirling_axes_slow" && s.from===733.8);
   assert.ok(status);
   const interval={"from":733.8,"end":736.8,"target":7,"expectedEnd":736.8,"kind":"modifier_troll_warlord_whirling_axes_slow","skill":"troll_warlord_whirling_axes_ranged","mask":15,"flags":0,"removed":736.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_troll_warlord_whirling_axes_slow","skill":"troll_warlord_whirling_axes_ranged","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_ranged','flights',{"at":104967,"views":[[104666,0,0,0],[104667,1,0,0],[104967,1,0,0],[105266,1,0,0],[105267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="troll_warlord_whirling_axes_ranged" && r.cast===33 && r.handle===545);
   const expected={"key":"troll_warlord_whirling_axes_ranged","actor":4,"target":-1,"attack":false,"head":[22744.85917,12613.97893],"tail":[22980.960634,12342.214186],"cast":33,"handle":545,"from":104667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:546}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_battle_trance','casts',{"at":770633,"views":[[770632,0,0,0],[770633,1,1,1],[771392,1,1,1],[771393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="troll_warlord_battle_trance" && r.cast===500 && r.actor===4);
   const expected={"key":"troll_warlord_battle_trance","item":false,"actor":4,"point":[17901.751879699248,18310.751879699248],"aim":null,"origin":[17902,18311],"at":770633,"cast":500,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17903,18311]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_berserkers_rage','hits',{"at":240633,"views":[[240632,0,0,0],[240633,1,1,1],[240992,1,1,1],[240993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="troll_warlord_berserkers_rage" && r.at===240633 && r.actor===4 && r.target===8);
   const expected={"key":"troll_warlord_berserkers_rage","actor":4,"at":240633,"target":8,"point":[22282,11510],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22283,11510]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_switch_stance','casts',{"at":29967,"views":[[29966,0,0,0],[29967,1,1,1],[30726,1,1,1],[30727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="troll_warlord_switch_stance" && r.cast===9 && r.actor===4);
   const expected={"key":"troll_warlord_switch_stance","item":false,"actor":4,"point":[21838.774436090225,10728.067669172933],"aim":null,"origin":[21835,10719],"at":29967,"cast":9,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21836,10719]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_melee','casts',{"at":110333,"views":[[110332,0,0,0],[110333,1,1,1],[111092,1,1,1],[111093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="troll_warlord_whirling_axes_melee" && r.cast===39 && r.actor===4);
   const expected={"key":"troll_warlord_whirling_axes_melee","item":false,"actor":4,"point":[22953.052631578947,12272.593984962406],"aim":null,"origin":[22953,12273],"at":110333,"cast":39,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22954,12273]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_melee','hits',{"at":110333,"views":[[110332,0,0,0],[110333,1,1,1],[110692,1,1,1],[110693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="troll_warlord_whirling_axes_melee" && r.at===110333 && r.actor===4 && r.target===8);
   const expected={"key":"troll_warlord_whirling_axes_melee","actor":4,"at":110333,"target":8,"point":[23031,12385],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[23032,12385]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_ranged','casts',{"at":104700,"views":[[104699,0,0,0],[104700,1,1,1],[105459,1,1,1],[105460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="troll_warlord_whirling_axes_ranged" && r.cast===33 && r.actor===4);
   const expected={"key":"troll_warlord_whirling_axes_ranged","item":false,"actor":4,"point":[23040,12274],"aim":[22674,12618],"origin":[23040,12274],"at":104700,"cast":33,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23041,12274]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['troll_warlord_whirling_axes_ranged','hits',{"at":104967,"views":[[104966,0,0,0],[104967,1,1,1],[105326,1,1,1],[105327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="troll_warlord_whirling_axes_ranged" && r.at===104967 && r.actor===4 && r.target===9);
   const expected={"key":"troll_warlord_whirling_axes_ranged","actor":4,"at":104967,"target":9,"point":[22678,12663],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22679,12663]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
