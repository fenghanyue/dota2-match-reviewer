// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['kunkka_admirals_rum','badges',{"at":599633,"views":[[599632,0,0,0],[599633,1,1,1],[609632,1,1,0],[609633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_kunkka_ghost_ship_damage_absorb");
   const status=statuses[0].find(s=>s.skill==="kunkka_admirals_rum" && s.kind==="modifier_kunkka_ghost_ship_damage_absorb" && s.from===599.633);
   assert.ok(status);
   const interval={"from":599.633,"end":609.633,"target":0,"expectedEnd":609.633,"kind":"modifier_kunkka_ghost_ship_damage_absorb","skill":"kunkka_admirals_rum","mask":15,"flags":0,"removed":609.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kunkka_ghost_ship_damage_absorb","skill":"kunkka_admirals_rum","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_ghostship','areas',{"at":600267,"views":[[600266,0,0,0],[600267,1,1,0],[600541,1,1,0],[600542,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="kunkka_ghostship" && r.cast===364 && r.owner===4406);
   const expected={"key":"kunkka_ghostship","actor":1,"cast":364,"owner":4406,"point":[23017.879,13621.337],"radius":450,"stolen":false,"impact":true,"phase":0,"from":600267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:451}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_ghostship','badges',{"at":1595733,"views":[[1595732,0,0,0],[1595733,1,1,1],[1596932,1,1,1],[1596933,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="kunkka_ghostship" && s.kind==="modifier_stunned" && s.from===1595.733);
   assert.ok(status);
   const interval={"from":1595.733,"end":1596.933,"target":5,"expectedEnd":1596.933,"kind":"modifier_stunned","skill":"kunkka_ghostship","mask":15,"flags":0,"removed":1596.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"kunkka_ghostship","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_ghostship','flights',{"at":598733,"views":[[597199,0,0,0],[597200,1,1,0],[598733,1,1,0],[600266,1,1,0],[600267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="kunkka_ghostship" && r.cast===364 && r.handle===4406);
   const expected={"key":"kunkka_ghostship","actor":1,"target":-1,"attack":false,"head":[24009.189723080002,13465.08770844],"tail":[24163.28730068,13440.79906524],"cast":364,"handle":4406,"from":597200,"targetHandle":0,"stolen":false,"origin":[24993.488,13309.944],"dest":[23017.878096147375,13621.33685123365]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:4407}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_tidebringer','badges',{"at":1442000,"views":[[1441999,0,0,0],[1442000,1,1,1],[1442166,1,1,1],[1442167,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_kunkka_tidebringer_slow");
   const status=statuses[5].find(s=>s.skill==="kunkka_tidebringer" && s.kind==="modifier_kunkka_tidebringer_slow" && s.from===1442);
   assert.ok(status);
   const interval={"from":1442,"end":1442.167,"target":5,"expectedEnd":1443,"kind":"modifier_kunkka_tidebringer_slow","skill":"kunkka_tidebringer","mask":15,"flags":0,"removed":1442.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kunkka_tidebringer_slow","skill":"kunkka_tidebringer","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_torrent','areas',{"at":101533,"views":[[101532,0,0,0],[101533,1,1,0],[104532,1,1,1],[104533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="kunkka_torrent" && r.cast===32 && r.owner===13240399);
   const expected={"key":"kunkka_torrent","actor":1,"cast":32,"owner":13240399,"point":[22701.406,12573.406],"from":101533,"warning":true,"stolen":false,"radius":250,"remaining":1600};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_torrent','badges',{"at":1590033,"views":[[1590032,0,0,0],[1590033,1,1,0],[1594032,1,1,0],[1594033,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_kunkka_torrent_slow");
   const status=statuses[5].find(s=>s.skill==="kunkka_torrent" && s.kind==="modifier_kunkka_torrent_slow" && s.from===1590.033);
   assert.ok(status);
   const interval={"from":1590.033,"end":1594.033,"target":5,"expectedEnd":1594.033,"kind":"modifier_kunkka_torrent_slow","skill":"kunkka_torrent","mask":15,"flags":0,"removed":1595.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_kunkka_torrent_slow","skill":"kunkka_torrent","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_x_marks_the_spot','areas',{"at":280833,"views":[[280832,0,0,0],[280833,1,1,1],[283832,1,1,1],[283833,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="kunkka_x_marks_the_spot" && r.cast===151 && r.owner===8307060);
   const expected={"key":"kunkka_x_marks_the_spot","actor":1,"cast":151,"owner":8307060,"target":8,"point":[22129.34,10717.149],"radius":0,"dest":[22129,10717],"from":280833};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_x_marks_the_spot','moves',{"at":283833,"views":[[283832,0,0,0],[283833,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="kunkka_x_marks_the_spot" && r.cast===151 && r.actor===8);
   const expected={"key":"kunkka_x_marks_the_spot","actor":8,"cast":151,"origin":[22402,10194],"dest":[22129,10717],"ended":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[22403,10194]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249957':[
  ['kunkka_tidal_wave','badges',{"at":3816300,"views":[[3816299,0,0,0],[3816300,1,1,0],[3817299,1,0,0],[3817300,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_disarmed");
   const status=statuses[6].find(s=>s.skill==="kunkka_tidal_wave" && s.kind==="modifier_disarmed" && s.from===3816.3);
   assert.ok(status);
   const interval={"from":3816.3,"end":3817.3,"target":6,"expectedEnd":3817.3,"kind":"modifier_disarmed","skill":"kunkka_tidal_wave","mask":15,"flags":0,"removed":3817.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_disarmed","skill":"kunkka_tidal_wave","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_tidal_wave','flights',{"at":3816700,"views":[[3815433,0,0,0],[3815434,1,1,0],[3816700,1,1,0],[3817966,1,1,0],[3817967,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="kunkka_tidal_wave" && r.cast===3826 && r.handle===32262);
   const expected={"key":"kunkka_tidal_wave","actor":3,"target":-1,"attack":false,"head":[14047.6972174,12605.26707884],"tail":[13891.9170814,12542.36602124],"cast":3826,"handle":32262,"from":3815434,"targetHandle":0,"stolen":false,"origin":[13225.957,12273.464],"dest":[14895.030068464994,12947.403976648404],"width":825};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:32263}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_tidal_wave','moves',{"at":3817300,"views":[[3816299,0,0,0],[3816300,1,1,0],[3817299,1,0,0],[3817300,1,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="kunkka_tidal_wave" && r.cast===3826 && r.actor===6);
   const expected={"key":"kunkka_tidal_wave","actor":6,"cast":3826,"origin":[13880,12596],"dest":[14436,12821],"ended":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[13881,12596]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['kunkka_tidebringer','actions',{"at":166467,"views":[[166466,0,0,0],[166467,1,1,0],[167226,1,1,0],[167227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="kunkka_tidebringer" && r.at===166467);
   const expected={"key":"kunkka_tidebringer","actor":3,"point":[10883,20728],"at":166467,"type":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:166468}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
