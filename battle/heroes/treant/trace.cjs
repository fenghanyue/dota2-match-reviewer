// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189909':[
  ['treant_eyes_in_the_forest','areas',{"at":1812900,"views":[[1812899,0,0,0],[1812900,1,0,1],[1985699,1,0,1],[1985700,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="treant_eyes_in_the_forest" && r.cast===2362 && r.owner===10521170);
   const expected={"key":"treant_eyes_in_the_forest","actor":6,"cast":2362,"owner":10521170,"point":[17856,16320],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_treant_eyes","axis":null,"phase":0,"normal":360000,"from":1812900};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_leech_seed','actions',{"at":146200,"views":[[146199,0,0,0],[146200,1,0,1],[146959,1,0,1],[146960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="treant_leech_seed" && r.at===146200);
   const expected={"key":"treant_leech_seed","actor":6,"point":[11944,22050.5],"at":146200,"type":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:146201}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_leech_seed','badges',{"at":72867,"views":[[72866,0,0,0],[72867,1,1,1],[73632,1,1,1],[73633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_treant_leech_seed_slow");
   const status=statuses[0].find(s=>s.skill==="treant_leech_seed" && s.kind==="modifier_treant_leech_seed_slow" && s.from===72.867);
   assert.ok(status);
   const interval={"from":72.867,"end":73.633,"target":0,"expectedEnd":73.617,"kind":"modifier_treant_leech_seed_slow","skill":"treant_leech_seed","mask":15,"flags":2,"removed":73.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_treant_leech_seed_slow","skill":"treant_leech_seed","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_leech_seed','flights',{"at":25516,"views":[[25332,0,0,0],[25333,1,0,0],[25516,1,0,0],[25699,1,0,0],[25700,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="treant_leech_seed" && r.cast===-1 && r.handle===1073741877);
   const expected={"key":"treant_leech_seed","actor":3,"target":6,"attack":false,"head":[10925.631578947368,20634.105263157893],"tail":[10850.253731343284,20604.492537313432],"cast":-1,"handle":1073741877,"from":25333,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741878}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_living_armor','badges',{"at":642700,"views":[[642699,0,0,0],[642700,1,1,0],[654966,1,1,0],[654967,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_treant_living_armor");
   const status=statuses[0].find(s=>s.skill==="treant_living_armor" && s.kind==="modifier_treant_living_armor" && s.from===642.7);
   assert.ok(status);
   const interval={"from":642.7,"end":654.967,"target":0,"expectedEnd":654.952,"kind":"modifier_treant_living_armor","skill":"treant_living_armor","mask":15,"flags":0,"removed":654.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_treant_living_armor","skill":"treant_living_armor","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_natures_grasp','areas',{"at":114600,"views":[[114599,0,0,0],[114600,1,0,1],[115399,1,0,1],[115400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="treant_natures_grasp" && r.cast===60 && r.owner===3934347);
   const expected={"key":"treant_natures_grasp","actor":6,"cast":60,"owner":3934347,"point":[12906.9375,21867.625],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":114600};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_natures_grasp','badges',{"at":177433,"views":[[177432,0,0,0],[177433,1,1,0],[180666,1,1,0],[180667,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_treant_natures_grasp_damage");
   const status=statuses[0].find(s=>s.skill==="treant_natures_grasp" && s.kind==="modifier_treant_natures_grasp_damage" && s.from===177.433 && s.auraSerial===5002);
   assert.ok(status);
   const interval={"from":177.433,"end":180.667,"target":0,"expectedEnd":177.933,"kind":"modifier_treant_natures_grasp_damage","skill":"treant_natures_grasp","mask":15,"flags":8,"removed":180.667,"auraSerial":5002};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_treant_natures_grasp_damage","skill":"treant_natures_grasp","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_natures_guise','badges',{"at":19767,"views":[[19766,0,0,0],[19767,1,0,1],[25366,1,0,1],[25367,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_treant_natures_guise_invis");
   const status=statuses[6].find(s=>s.skill==="treant_natures_guise" && s.kind==="modifier_treant_natures_guise_invis" && s.from===19.767);
   assert.ok(status);
   const interval={"from":19.767,"end":25.367,"target":6,"expectedEnd":null,"kind":"modifier_treant_natures_guise_invis","skill":"treant_natures_guise","mask":10,"flags":0,"removed":25.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_treant_natures_guise_invis","skill":"treant_natures_guise","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_overgrowth','badges',{"at":790133,"views":[[790132,0,0,0],[790133,1,0,1],[793132,1,0,1],[793133,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_treant_overgrowth");
   const status=statuses[0].find(s=>s.skill==="treant_overgrowth" && s.kind==="modifier_treant_overgrowth" && s.from===790.133);
   assert.ok(status);
   const interval={"from":790.133,"end":793.133,"target":0,"expectedEnd":793.133,"kind":"modifier_treant_overgrowth","skill":"treant_overgrowth","mask":15,"flags":2,"removed":793.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_treant_overgrowth","skill":"treant_overgrowth","rank":3,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_eyes_in_the_forest','casts',{"at":1812900,"views":[[1812899,0,0,0],[1812900,1,0,1],[1813659,1,0,1],[1813660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="treant_eyes_in_the_forest" && r.cast===2362 && r.actor===6);
   const expected={"key":"treant_eyes_in_the_forest","item":false,"actor":6,"point":[18070,16597],"aim":null,"origin":[18070,16597],"at":1812900,"cast":2362,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18071,16597]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_leech_seed','hits',{"at":25367,"views":[[25366,0,0,0],[25367,1,1,1],[25726,1,1,1],[25727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="treant_leech_seed" && r.at===25367 && r.actor===6 && r.target===3);
   const expected={"key":"treant_leech_seed","actor":6,"at":25367,"target":3,"point":[10849,20604],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10850,20604]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_natures_grasp','casts',{"at":114600,"views":[[114599,0,0,0],[114600,1,0,1],[115359,1,0,1],[115360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="treant_natures_grasp" && r.cast===60 && r.actor===6);
   const expected={"key":"treant_natures_grasp","item":false,"actor":6,"point":[11979,20689],"aim":null,"origin":[11979,20689],"at":114600,"cast":60,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11980,20689]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['treant_natures_grasp','hits',{"at":177033,"views":[[177032,0,0,0],[177033,1,1,1],[177392,1,1,1],[177393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="treant_natures_grasp" && r.at===177033 && r.actor===6 && r.target===3);
   const expected={"key":"treant_natures_grasp","actor":6,"at":177033,"target":3,"point":[11145,21148],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11146,21148]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
