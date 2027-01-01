// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169999992':[
  ['visage_grave_chill','badges',{"at":588433,"views":[[588432,0,0,0],[588433,1,1,1],[593432,1,1,1],[593433,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_visage_grave_chill_debuff");
   const status=statuses[0].find(s=>s.skill==="visage_grave_chill" && s.kind==="modifier_visage_grave_chill_debuff" && s.from===588.433);
   assert.ok(status);
   const interval={"from":588.433,"end":593.433,"target":0,"expectedEnd":593.433,"kind":"modifier_visage_grave_chill_debuff","skill":"visage_grave_chill","mask":15,"flags":0,"removed":593.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_visage_grave_chill_debuff","skill":"visage_grave_chill","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_grave_chill','casts',{"at":150500,"views":[[150499,0,0,0],[150500,1,1,1],[151259,1,1,1],[151260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="visage_grave_chill" && r.cast===152 && r.actor===6);
   const expected={"key":"visage_grave_chill","item":false,"actor":6,"point":[22424,12959],"aim":[22768,12512],"origin":[22424,12959],"at":150500,"cast":152,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22425,12959]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_gravekeepers_cloak','casts',{"at":1891067,"views":[[1891066,0,0,0],[1891067,1,1,1],[1891826,1,1,1],[1891827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="visage_gravekeepers_cloak" && r.cast===3175 && r.actor===6);
   const expected={"key":"visage_gravekeepers_cloak","item":false,"actor":6,"point":[17045,16185],"aim":null,"origin":[17045,16185],"at":1891067,"cast":3175,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17046,16185]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_silent_as_the_grave','badges',{"at":27167,"views":[[27166,0,0,0],[27167,1,1,1],[35966,1,0,1],[35967,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_visage_silent_as_the_grave_bonus");
   const status=statuses[6].find(s=>s.skill==="visage_silent_as_the_grave" && s.kind==="modifier_visage_silent_as_the_grave_bonus" && s.from===27.167);
   assert.ok(status);
   const interval={"from":27.167,"end":35.967,"target":6,"expectedEnd":null,"kind":"modifier_visage_silent_as_the_grave_bonus","skill":"visage_silent_as_the_grave","mask":15,"flags":0,"removed":35.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_visage_silent_as_the_grave_bonus","skill":"visage_silent_as_the_grave","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_silent_as_the_grave','casts',{"at":27167,"views":[[27166,0,0,0],[27167,1,1,1],[27926,1,1,1],[27927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="visage_silent_as_the_grave" && r.cast===14 && r.actor===6);
   const expected={"key":"visage_silent_as_the_grave","item":false,"actor":6,"point":[21103.51879699248,12049.30827067669],"aim":null,"origin":[21106,12057],"at":27167,"cast":14,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21107,12057]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_soul_assumption','casts',{"at":24500,"views":[[24499,0,0,0],[24500,1,1,1],[25259,1,1,1],[25260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="visage_soul_assumption" && r.cast===9 && r.actor===6);
   const expected={"key":"visage_soul_assumption","item":false,"actor":6,"point":[21195,12137],"aim":[21502,11617],"origin":[21195,12137],"at":24500,"cast":9,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21196,12137]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_soul_assumption','flights',{"at":24850,"views":[[24532,0,0,0],[24533,1,0,0],[24850,1,0,0],[25166,1,0,0],[25167,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="visage_soul_assumption" && r.cast===9 && r.handle===1073741834);
   const expected={"key":"visage_soul_assumption","actor":6,"target":3,"attack":false,"head":[21356.563909774435,11863.766917293233],"tail":[21264.533834586466,12018.42857142857],"cast":9,"handle":1073741834,"from":24533,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741835}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_soul_assumption','hits',{"at":24967,"views":[[24966,0,0,0],[24967,1,1,1],[25326,1,1,1],[25327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="visage_soul_assumption" && r.at===24967 && r.actor===6 && r.target===3);
   const expected={"key":"visage_soul_assumption","actor":6,"at":24967,"target":3,"point":[21502,11617],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21503,11617]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_stone_form_self_cast','casts',{"at":684633,"views":[[684632,0,0,0],[684633,1,1,1],[685392,1,1,1],[685393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="visage_stone_form_self_cast" && r.cast===860 && r.actor===6);
   const expected={"key":"visage_stone_form_self_cast","item":false,"actor":6,"point":[19076.268656716416,16018.373134328358],"aim":null,"origin":[19075,16010],"at":684633,"cast":860,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19076,16010]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_summon_familiars','areas',{"at":603367,"views":[[603366,0,0,0],[603367,1,0,1],[859766,1,0,1],[859767,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="visage_summon_familiars" && r.cast===748 && r.owner===11290759);
   const expected={"key":"visage_summon_familiars","actor":6,"cast":748,"owner":11290759,"point":[12586.719,20687.5],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_visage_familiar1","axis":null,"phase":0,"normal":-1000,"from":603367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_summon_familiars','casts',{"at":603367,"views":[[603366,0,0,0],[603367,1,0,1],[604126,1,0,1],[604127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="visage_summon_familiars" && r.cast===748 && r.actor===6);
   const expected={"key":"visage_summon_familiars","item":false,"actor":6,"point":[12387.57142857143,20690.225563909775],"aim":null,"origin":[12397,20687],"at":603367,"cast":748,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12398,20687]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_summon_familiars','hits',{"at":844567,"views":[[844566,0,0,0],[844567,1,0,0],[844926,1,0,0],[844927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="visage_summon_familiars" && r.at===844567 && r.actor===-1 && r.target===0);
   const expected={"key":"visage_summon_familiars","actor":-1,"at":844567,"target":0,"point":[15991,16587],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15992,16587]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_summon_familiars_stone_form','badges',{"at":836233,"views":[[836232,0,0,0],[836233,1,0,0],[837032,1,0,0],[837033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="visage_summon_familiars_stone_form" && s.kind==="modifier_stunned" && s.from===836.233);
   assert.ok(status);
   const interval={"from":836.233,"end":837.033,"target":0,"expectedEnd":837.0329999999999,"kind":"modifier_stunned","skill":"visage_summon_familiars_stone_form","mask":15,"flags":0,"removed":837.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"visage_summon_familiars_stone_form","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['visage_summon_familiars_stone_form','hits',{"at":685200,"views":[[685199,0,0,0],[685200,1,0,0],[685559,1,0,0],[685560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="visage_summon_familiars_stone_form" && r.at===685200 && r.actor===-1 && r.target===1);
   const expected={"key":"visage_summon_familiars_stone_form","actor":-1,"at":685200,"target":1,"point":[18596,14904],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18597,14904]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
