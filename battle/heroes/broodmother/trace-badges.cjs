// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['broodmother_incapacitating_bite','badges',{"at":1051267,"views":[[1051266,0,0,0],[1051267,1,1,1],[1052532,1,1,1],[1052533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_broodmother_incapacitating_bite_orb");
   const status=statuses[0].find(s=>s.skill==="broodmother_incapacitating_bite" && s.kind==="modifier_broodmother_incapacitating_bite_orb" && s.from===1051.267);
   assert.ok(status);
   const interval={"from":1051.267,"end":1052.533,"target":0,"expectedEnd":1053.267,"kind":"modifier_broodmother_incapacitating_bite_orb","skill":"broodmother_incapacitating_bite","mask":15,"flags":0,"removed":1052.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_incapacitating_bite_orb","skill":"broodmother_incapacitating_bite","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_insatiable_hunger','badges',{"at":102700,"views":[[102699,0,0,0],[102700,1,1,1],[105166,0,0,0],[105167,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_broodmother_insatiable_hunger");
   const status=statuses[8].find(s=>s.skill==="broodmother_insatiable_hunger" && s.kind==="modifier_broodmother_insatiable_hunger" && s.from===102.7 && s.auraSerial===3120);
   assert.ok(status);
   const interval={"from":102.7,"end":105.167,"target":8,"expectedEnd":103.2,"kind":"modifier_broodmother_insatiable_hunger","skill":"broodmother_insatiable_hunger","mask":15,"flags":8,"removed":105.167,"auraSerial":3120};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_insatiable_hunger","skill":"broodmother_insatiable_hunger","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_poison_sting','badges',{"at":1051500,"views":[[1051499,0,0,0],[1051500,1,0,0],[1052532,1,0,0],[1052533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_broodmother_poison_sting_debuff");
   const status=statuses[0].find(s=>s.skill==="broodmother_poison_sting" && s.kind==="modifier_broodmother_poison_sting_debuff" && s.from===1051.5);
   assert.ok(status);
   const interval={"from":1051.5,"end":1052.533,"target":0,"expectedEnd":1053.5,"kind":"modifier_broodmother_poison_sting_debuff","skill":"broodmother_poison_sting","mask":15,"flags":0,"removed":1052.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_poison_sting_debuff","skill":"broodmother_poison_sting","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_spawn_spiderite','badges',{"at":1051500,"views":[[1051499,0,0,0],[1051500,1,1,1],[1052532,1,1,1],[1052533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_broodmother_spawn_spiderite_debuff");
   const status=statuses[0].find(s=>s.skill==="broodmother_spawn_spiderite" && s.kind==="modifier_broodmother_spawn_spiderite_debuff" && s.from===1051.5);
   assert.ok(status);
   const interval={"from":1051.5,"end":1052.533,"target":0,"expectedEnd":1053.5,"kind":"modifier_broodmother_spawn_spiderite_debuff","skill":"broodmother_spawn_spiderite","mask":15,"flags":0,"removed":1052.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_spawn_spiderite_debuff","skill":"broodmother_spawn_spiderite","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_spawn_spiderlings','badges',{"at":1050733,"views":[[1050732,0,0,0],[1050733,1,1,1],[1052532,1,1,1],[1052533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_broodmother_spawn_spiderlings");
   const status=statuses[0].find(s=>s.skill==="broodmother_spawn_spiderlings" && s.kind==="modifier_broodmother_spawn_spiderlings" && s.from===1050.733);
   assert.ok(status);
   const interval={"from":1050.733,"end":1052.533,"target":0,"expectedEnd":1070.733,"kind":"modifier_broodmother_spawn_spiderlings","skill":"broodmother_spawn_spiderlings","mask":15,"flags":0,"removed":1052.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_spawn_spiderlings","skill":"broodmother_spawn_spiderlings","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_spiders_milk','badges',{"at":40633,"views":[[40632,0,0,0],[40633,1,1,1],[42732,1,0,1],[42733,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_broodmother_spiders_milk_heal");
   const status=statuses[8].find(s=>s.skill==="broodmother_spiders_milk" && s.kind==="modifier_broodmother_spiders_milk_heal" && s.from===40.633);
   assert.ok(status);
   const interval={"from":40.633,"end":42.733,"target":8,"expectedEnd":43.633,"kind":"modifier_broodmother_spiders_milk_heal","skill":"broodmother_spiders_milk","mask":15,"flags":0,"removed":42.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_spiders_milk_heal","skill":"broodmother_spiders_milk","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_spin_web','badges',{"at":1972600,"views":[[1972599,0,0,0],[1972600,1,1,1],[1972899,1,1,1],[1972900,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_broodmother_spin_web");
   const status=statuses[1].find(s=>s.skill==="broodmother_spin_web" && s.kind==="modifier_broodmother_spin_web" && s.from===1972.6);
   assert.ok(status);
   const interval={"from":1972.6,"end":1972.9,"target":1,"expectedEnd":null,"kind":"modifier_broodmother_spin_web","skill":"broodmother_spin_web","mask":15,"flags":0,"removed":1972.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_spin_web","skill":"broodmother_spin_web","rank":5,"benefit":null};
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
 '9165539324':[
  ['broodmother_sticky_snare','badges',{"at":4765067,"views":[[4765066,0,0,0],[4765067,1,1,1],[4768066,1,1,1],[4768067,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_broodmother_sticky_snare_root");
   const status=statuses[5].find(s=>s.skill==="broodmother_sticky_snare" && s.kind==="modifier_broodmother_sticky_snare_root" && s.from===4765.067);
   assert.ok(status);
   const interval={"from":4765.067,"end":4768.067,"target":5,"expectedEnd":4768.067,"kind":"modifier_broodmother_sticky_snare_root","skill":"broodmother_sticky_snare","mask":15,"flags":0,"removed":4768.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_broodmother_sticky_snare_root","skill":"broodmother_sticky_snare","rank":3,"benefit":null};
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
