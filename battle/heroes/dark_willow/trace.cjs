// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['dark_willow_bedlam','badges',{"at":567800,"views":[[567799,0,0,0],[567800,1,1,0],[573299,1,1,0],[573300,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_dark_willow_bedlam");
   const status=statuses[2].find(s=>s.skill==="dark_willow_bedlam" && s.kind==="modifier_dark_willow_bedlam" && s.from===567.8);
   assert.ok(status);
   const interval={"from":567.8,"end":573.3,"target":2,"expectedEnd":573.3,"kind":"modifier_dark_willow_bedlam","skill":"dark_willow_bedlam","mask":5,"flags":0,"removed":573.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_willow_bedlam","skill":"dark_willow_bedlam","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_bedlam','flights',{"at":567900,"views":[[567799,0,0,0],[567800,1,0,0],[567900,1,0,0],[567999,1,0,0],[568000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="dark_willow_bedlam" && r.cast===-1 && r.handle===1073745609);
   const expected={"key":"dark_willow_bedlam","actor":-1,"target":9,"attack":false,"head":[9360.699248120301,19990.774436090225],"tail":[9481,20081],"cast":-1,"handle":1073745609,"from":567800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745610}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_bramble_maze','areas',{"at":7000,"views":[[6999,0,0,0],[7000,1,1,1],[7066,1,1,1],[7067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="dark_willow_bramble_maze" && r.cast===5 && r.owner===10832251);
   const expected={"key":"dark_willow_bramble_maze","actor":2,"cast":5,"owner":10832251,"point":[16013.75,11449.625],"radius":90,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":12000,"from":7000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:91}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_bramble_maze','badges',{"at":2390367,"views":[[2390366,0,0,0],[2390367,1,1,0],[2392866,1,1,0],[2392867,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_dark_willow_bramble_maze");
   const status=statuses[4].find(s=>s.skill==="dark_willow_bramble_maze" && s.kind==="modifier_dark_willow_bramble_maze" && s.from===2390.367);
   assert.ok(status);
   const interval={"from":2390.367,"end":2392.867,"target":4,"expectedEnd":2392.867,"kind":"modifier_dark_willow_bramble_maze","skill":"dark_willow_bramble_maze","mask":15,"flags":2,"removed":2392.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_willow_bramble_maze","skill":"dark_willow_bramble_maze","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_cursed_crown','badges',{"at":2376900,"views":[[2376899,0,0,0],[2376900,1,1,0],[2380899,1,1,0],[2380900,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_dark_willow_cursed_crown");
   const status=statuses[2].find(s=>s.skill==="dark_willow_cursed_crown" && s.kind==="modifier_dark_willow_cursed_crown" && s.from===2376.9);
   assert.ok(status);
   const interval={"from":2376.9,"end":2380.9,"target":2,"expectedEnd":2380.9333333,"kind":"modifier_dark_willow_cursed_crown","skill":"dark_willow_cursed_crown","mask":15,"flags":0,"removed":2380.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_willow_cursed_crown","skill":"dark_willow_cursed_crown","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_shadow_realm','badges',{"at":108767,"views":[[108766,0,0,0],[108767,1,1,1],[111666,1,1,0],[111667,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_dark_willow_shadow_realm_buff");
   const status=statuses[2].find(s=>s.skill==="dark_willow_shadow_realm" && s.kind==="modifier_dark_willow_shadow_realm_buff" && s.from===108.767);
   assert.ok(status);
   const interval={"from":108.767,"end":111.667,"target":2,"expectedEnd":113.767,"kind":"modifier_dark_willow_shadow_realm_buff","skill":"dark_willow_shadow_realm","mask":15,"flags":0,"removed":111.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_willow_shadow_realm_buff","skill":"dark_willow_shadow_realm","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_terrorize','badges',{"at":2274967,"views":[[2274966,0,0,0],[2274967,1,1,0],[2278166,1,1,0],[2278167,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_dark_willow_debuff_fear");
   const status=statuses[5].find(s=>s.skill==="dark_willow_terrorize" && s.kind==="modifier_dark_willow_debuff_fear" && s.from===2274.967);
   assert.ok(status);
   const interval={"from":2274.967,"end":2278.167,"target":5,"expectedEnd":2278.167,"kind":"modifier_dark_willow_debuff_fear","skill":"dark_willow_terrorize","mask":15,"flags":4,"removed":2278.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_willow_debuff_fear","skill":"dark_willow_terrorize","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_bedlam','casts',{"at":567800,"views":[[567799,0,0,0],[567800,1,1,0],[568559,1,1,0],[568560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dark_willow_bedlam" && r.cast===548 && r.actor===2);
   const expected={"key":"dark_willow_bedlam","item":false,"actor":2,"point":[9647,19969],"aim":null,"origin":[9647,19969],"at":567800,"cast":548,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9648,19969]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_bedlam','hits',{"at":567933,"views":[[567932,0,0,0],[567933,1,1,1],[568292,1,1,1],[568293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dark_willow_bedlam" && r.at===567933 && r.actor===2 && r.target===9);
   const expected={"key":"dark_willow_bedlam","actor":2,"at":567933,"target":9,"point":[9254,19911],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9255,19911]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_bramble_maze','casts',{"at":6667,"views":[[6666,0,0,0],[6667,1,1,1],[7426,1,1,1],[7427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dark_willow_bramble_maze" && r.cast===5 && r.actor===2);
   const expected={"key":"dark_willow_bramble_maze","item":false,"actor":2,"point":[16622,12024],"aim":null,"origin":[16622,12024],"at":6667,"cast":5,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16623,12024]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_bramble_maze','hits',{"at":7567,"views":[[7566,0,0,0],[7567,1,1,1],[7926,1,1,1],[7927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dark_willow_bramble_maze" && r.at===7567 && r.actor===2 && r.target===6);
   const expected={"key":"dark_willow_bramble_maze","actor":2,"at":7567,"target":6,"point":[15903,11433],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15904,11433]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_willow_cursed_crown','casts',{"at":587467,"views":[[587466,0,0,0],[587467,1,1,1],[588226,1,1,1],[588227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dark_willow_cursed_crown" && r.cast===568 && r.actor===2);
   const expected={"key":"dark_willow_cursed_crown","item":false,"actor":2,"point":[10501,19820],"aim":[10113,19650],"origin":[10501,19820],"at":587467,"cast":568,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10502,19820]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
