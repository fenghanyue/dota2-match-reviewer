// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['sandking_burrowstrike','badges',{"at":1697900,"views":[[1697899,0,0,0],[1697900,1,1,1],[1699699,1,0,1],[1699700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_sandking_impale");
   const status=statuses[0].find(s=>s.skill==="sandking_burrowstrike" && s.kind==="modifier_sandking_impale" && s.from===1697.9);
   assert.ok(status);
   const interval={"from":1697.9,"end":1699.7,"target":0,"expectedEnd":1699.7,"kind":"modifier_sandking_impale","skill":"sandking_burrowstrike","mask":15,"flags":0,"removed":1699.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sandking_impale","skill":"sandking_burrowstrike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_caustic_finale','badges',{"at":1697900,"views":[[1697899,0,0,0],[1697900,1,1,1],[1699766,1,0,1],[1699767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_sand_king_caustic_finale_orb");
   const status=statuses[0].find(s=>s.skill==="sandking_caustic_finale" && s.kind==="modifier_sand_king_caustic_finale_orb" && s.from===1697.9);
   assert.ok(status);
   const interval={"from":1697.9,"end":1699.767,"target":0,"expectedEnd":1702.4,"kind":"modifier_sand_king_caustic_finale_orb","skill":"sandking_caustic_finale","mask":15,"flags":0,"removed":1699.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sand_king_caustic_finale_orb","skill":"sandking_caustic_finale","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_epicenter','badges',{"at":1698233,"views":[[1698232,0,0,0],[1698233,1,1,1],[1699732,1,0,1],[1699733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_sand_king_epicenter_slow");
   const status=statuses[0].find(s=>s.skill==="sandking_epicenter" && s.kind==="modifier_sand_king_epicenter_slow" && s.from===1698.233);
   assert.ok(status);
   const interval={"from":1698.233,"end":1699.733,"target":0,"expectedEnd":1699.733,"kind":"modifier_sand_king_epicenter_slow","skill":"sandking_epicenter","mask":15,"flags":0,"removed":1699.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sand_king_epicenter_slow","skill":"sandking_epicenter","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_sand_storm','badges',{"at":2396300,"views":[[2396299,0,0,0],[2396300,1,1,0],[2397766,1,1,0],[2397767,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_sandking_sand_storm_slow");
   const status=statuses[2].find(s=>s.skill==="sandking_sand_storm" && s.kind==="modifier_sandking_sand_storm_slow" && s.from===2396.3 && s.auraSerial===90695);
   assert.ok(status);
   const interval={"from":2396.3,"end":2397.767,"target":2,"expectedEnd":2396.8,"kind":"modifier_sandking_sand_storm_slow","skill":"sandking_sand_storm","mask":15,"flags":8,"removed":2397.767,"auraSerial":90695};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sandking_sand_storm_slow","skill":"sandking_sand_storm","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_scorpion_strike','areas',{"at":210000,"views":[[209999,0,0,0],[210000,1,0,1],[210274,1,0,1],[210275,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="sandking_scorpion_strike" && r.cast===168 && r.owner===0);
   const expected={"key":"sandking_scorpion_strike","actor":7,"cast":168,"owner":0,"point":[16486.898,16616.441],"radius":230,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:231}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_scorpion_strike','badges',{"at":1698700,"views":[[1698699,0,0,0],[1698700,1,0,1],[1699766,1,0,1],[1699767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_sand_king_scorpion_strike_slow");
   const status=statuses[0].find(s=>s.skill==="sandking_scorpion_strike" && s.kind==="modifier_sand_king_scorpion_strike_slow" && s.from===1698.7);
   assert.ok(status);
   const interval={"from":1698.7,"end":1699.767,"target":0,"expectedEnd":1703.7,"kind":"modifier_sand_king_scorpion_strike_slow","skill":"sandking_scorpion_strike","mask":15,"flags":0,"removed":1699.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sand_king_scorpion_strike_slow","skill":"sandking_scorpion_strike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_sand_storm','casts',{"at":20733,"views":[[20732,0,0,0],[20733,1,1,1],[21492,1,1,1],[21493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sandking_sand_storm" && r.cast===9 && r.actor===7);
   const expected={"key":"sandking_sand_storm","item":false,"actor":7,"point":[16489,16291],"aim":null,"origin":[16489,16291],"at":20733,"cast":9,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16490,16291]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_sand_storm','hits',{"at":27000,"views":[[26999,0,0,0],[27000,1,1,1],[27359,1,1,1],[27360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="sandking_sand_storm" && r.at===27000 && r.actor===7 && r.target===4);
   const expected={"key":"sandking_sand_storm","actor":7,"at":27000,"target":4,"point":[16036,16243],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16037,16243]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_scorpion_strike','casts',{"at":209967,"views":[[209966,0,0,0],[209967,1,1,1],[210726,1,1,1],[210727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sandking_scorpion_strike" && r.cast===168 && r.actor===7);
   const expected={"key":"sandking_scorpion_strike","item":false,"actor":7,"point":[16542,16715],"aim":null,"origin":[16542,16715],"at":209967,"cast":168,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16543,16715]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sandking_scorpion_strike','hits',{"at":209967,"views":[[209966,0,0,0],[209967,1,1,1],[210326,1,1,1],[210327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="sandking_scorpion_strike" && r.at===209967 && r.actor===7 && r.target===4);
   const expected={"key":"sandking_scorpion_strike","actor":7,"at":209967,"target":4,"point":[16407,16555],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16408,16555]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249886':[
  ['sandking_sand_storm','areas',{"at":2450967,"views":[[2450966,0,0,0],[2450967,1,1,1],[2455399,1,0,1],[2455400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="sandking_sand_storm" && r.cast===2682 && r.owner===10013139);
   const expected={"key":"sandking_sand_storm","actor":6,"cast":2682,"owner":10013139,"point":[16822.781,15690.0625],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":28000,"from":2450967};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
