// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['night_stalker_crippling_fear','areas',{"at":231600,"views":[[231599,0,0,0],[231600,1,1,1],[234599,1,1,1],[234600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="night_stalker_crippling_fear" && r.cast===156 && r.owner===3704184);
   const expected={"key":"night_stalker_crippling_fear","actor":2,"cast":156,"owner":3704184,"point":[10436,20181],"radius":350,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":3000,"from":231600};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['night_stalker_darkness','badges',{"at":688667,"views":[[688666,0,0,0],[688667,1,1,0],[718666,1,1,0],[718667,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_night_stalker_darkness");
   const status=statuses[2].find(s=>s.skill==="night_stalker_darkness" && s.kind==="modifier_night_stalker_darkness" && s.from===688.667);
   assert.ok(status);
   const interval={"from":688.667,"end":718.667,"target":2,"expectedEnd":718.667,"kind":"modifier_night_stalker_darkness","skill":"night_stalker_darkness","mask":13,"flags":0,"removed":718.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_night_stalker_darkness","skill":"night_stalker_darkness","rank":4,"benefit":true,"detail":"night-darkness"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['night_stalker_void','badges',{"at":1191200,"views":[[1191199,0,0,0],[1191200,1,1,1],[1191332,1,1,1],[1191333,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="night_stalker_void" && s.kind==="modifier_stunned" && s.from===1191.2);
   assert.ok(status);
   const interval={"from":1191.2,"end":1191.333,"target":5,"expectedEnd":1191.3,"kind":"modifier_stunned","skill":"night_stalker_void","mask":15,"flags":1,"removed":1191.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"night_stalker_void","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['night_stalker_crippling_fear','casts',{"at":231567,"views":[[231566,0,0,0],[231567,1,1,1],[232326,1,1,1],[232327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="night_stalker_crippling_fear" && r.cast===156 && r.actor===2);
   const expected={"key":"night_stalker_crippling_fear","item":false,"actor":2,"point":[10440.962406015038,20172.563909774435],"aim":null,"origin":[10436,20181],"at":231567,"cast":156,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10437,20181]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['night_stalker_darkness','casts',{"at":688633,"views":[[688632,0,0,0],[688633,1,1,0],[689392,1,1,0],[689393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="night_stalker_darkness" && r.cast===650 && r.actor===2);
   const expected={"key":"night_stalker_darkness","item":false,"actor":2,"point":[10259.014925373134,19099.388059701494],"aim":null,"origin":[10258,19107],"at":688633,"cast":650,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10259,19107]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['night_stalker_midnight_feast','casts',{"at":332533,"views":[[332532,0,0,0],[332533,1,1,1],[333292,1,1,1],[333293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="night_stalker_midnight_feast" && r.cast===248 && r.actor===2);
   const expected={"key":"night_stalker_midnight_feast","item":false,"actor":2,"point":[11408,20352],"aim":null,"origin":[11408,20352],"at":332533,"cast":248,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11409,20352]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['night_stalker_void','casts',{"at":56300,"views":[[56299,0,0,0],[56300,1,1,1],[57059,1,1,1],[57060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="night_stalker_void" && r.cast===32 && r.actor===2);
   const expected={"key":"night_stalker_void","item":false,"actor":2,"point":[9932,20354],"aim":[9243,20503],"origin":[9932,20354],"at":56300,"cast":32,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9933,20354]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['night_stalker_void','hits',{"at":56300,"views":[[56299,0,0,0],[56300,1,1,1],[56659,1,1,1],[56660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="night_stalker_void" && r.at===56300 && r.actor===2 && r.target===8);
   const expected={"key":"night_stalker_void","actor":2,"at":56300,"target":8,"point":[9243,20503],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9244,20503]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249993':[
  ['night_stalker_crippling_fear','badges',{"at":1124267,"views":[[1124266,0,0,0],[1124267,1,1,1],[1125332,1,1,1],[1125333,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_night_stalker_crippling_fear");
   const status=statuses[0].find(s=>s.skill==="night_stalker_crippling_fear" && s.kind==="modifier_night_stalker_crippling_fear" && s.from===1124.267);
   assert.ok(status);
   const interval={"from":1124.267,"end":1125.333,"target":0,"expectedEnd":1124.767,"kind":"modifier_night_stalker_crippling_fear","skill":"night_stalker_crippling_fear","mask":15,"flags":4,"removed":1125.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_night_stalker_crippling_fear","skill":"night_stalker_crippling_fear","rank":2,"benefit":false,"detail":"night-silence"};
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
 '9166399977':[
  ['night_stalker_void','areas',{"at":1242700,"views":[[1242699,0,0,0],[1242700,1,1,1],[1242974,0,0,0],[1242975,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="night_stalker_void" && r.cast===1751 && r.owner===6570379);
   const expected={"key":"night_stalker_void","actor":0,"cast":1751,"owner":6570379,"point":[9593.406,15111.031],"radius":400,"impact":true,"phase":0.24363636363636362,"from":1242633};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
