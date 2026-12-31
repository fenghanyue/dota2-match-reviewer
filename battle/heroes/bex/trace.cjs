// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['bex_cosmic_horrors','areas',{"at":40067,"views":[[40066,0,0,0],[40067,1,1,0],[40341,1,1,0],[40342,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="bex_cosmic_horrors" && r.cast===11 && r.owner===0);
   const expected={"key":"bex_cosmic_horrors","actor":4,"cast":11,"owner":0,"point":[10365.889,21109.83],"radius":275,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:276}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_cosmic_horrors','badges',{"at":67967,"views":[[67966,0,0,0],[67967,1,1,1],[68966,1,1,1],[68967,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bex_cosmic_horrors_rooted");
   const status=statuses[5].find(s=>s.skill==="bex_cosmic_horrors" && s.kind==="modifier_bex_cosmic_horrors_rooted" && s.from===67.967);
   assert.ok(status);
   const interval={"from":67.967,"end":68.967,"target":5,"expectedEnd":68.967,"kind":"modifier_bex_cosmic_horrors_rooted","skill":"bex_cosmic_horrors","mask":15,"flags":2,"removed":68.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_cosmic_horrors_rooted","skill":"bex_cosmic_horrors","rank":3,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_eldritch_grasp','badges',{"at":2146300,"views":[[2146299,0,0,0],[2146300,1,1,1],[2149299,1,1,1],[2149300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bex_eldritch_grasp");
   const status=statuses[0].find(s=>s.skill==="bex_eldritch_grasp" && s.kind==="modifier_bex_eldritch_grasp" && s.from===2146.3);
   assert.ok(status);
   const interval={"from":2146.3,"end":2149.3,"target":0,"expectedEnd":2149.3,"kind":"modifier_bex_eldritch_grasp","skill":"bex_eldritch_grasp","mask":15,"flags":0,"removed":2149.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_eldritch_grasp","skill":"bex_eldritch_grasp","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_engorge','badges',{"at":535800,"views":[[535799,0,0,0],[535800,1,1,1],[537799,1,1,1],[537800,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_bex_engorge");
   const status=statuses[4].find(s=>s.skill==="bex_engorge" && s.kind==="modifier_bex_engorge" && s.from===535.8);
   assert.ok(status);
   const interval={"from":535.8,"end":537.8,"target":4,"expectedEnd":537.8,"kind":"modifier_bex_engorge","skill":"bex_engorge","mask":15,"flags":0,"removed":537.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_engorge","skill":"bex_engorge","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_howling_mass','badges',{"at":530633,"views":[[530632,0,0,0],[530633,1,1,1],[543132,1,1,0],[543133,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_bex_howling_mass");
   const status=statuses[4].find(s=>s.skill==="bex_howling_mass" && s.kind==="modifier_bex_howling_mass" && s.from===530.633);
   assert.ok(status);
   const interval={"from":530.633,"end":543.133,"target":4,"expectedEnd":543.133,"kind":"modifier_bex_howling_mass","skill":"bex_howling_mass","mask":15,"flags":16,"removed":545.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_howling_mass","skill":"bex_howling_mass","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_madness','badges',{"at":369200,"views":[[369199,0,0,0],[369200,1,1,0],[369866,1,1,0],[369867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bex_madness_debuff");
   const status=statuses[5].find(s=>s.skill==="bex_madness" && s.kind==="modifier_bex_madness_debuff" && s.from===369.2);
   assert.ok(status);
   const interval={"from":369.2,"end":369.867,"target":5,"expectedEnd":371.7,"kind":"modifier_bex_madness_debuff","skill":"bex_madness","mask":15,"flags":4,"removed":369.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_madness_debuff","skill":"bex_madness","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_shriek','badges',{"at":90500,"views":[[90499,0,0,0],[90500,1,1,1],[94499,1,1,1],[94500,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_bex_shriek");
   const status=statuses[4].find(s=>s.skill==="bex_shriek" && s.kind==="modifier_bex_shriek" && s.from===90.5);
   assert.ok(status);
   const interval={"from":90.5,"end":94.5,"target":4,"expectedEnd":94.5,"kind":"modifier_bex_shriek","skill":"bex_shriek","mask":15,"flags":16,"removed":94.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_shriek","skill":"bex_shriek","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_shriek','channels',{"at":92500,"views":[[90499,0,0,0],[90500,1,1,1],[92500,1,1,1],[94499,1,1,1],[94500,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="bex_shriek" && r.cast===94);
   const expected={"key":"bex_shriek","actor":4,"cast":94,"dest":null,"elapsed":2000,"normal":4000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:2001}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_cosmic_horrors','casts',{"at":39300,"views":[[39299,0,0,0],[39300,1,1,1],[40059,1,1,1],[40060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bex_cosmic_horrors" && r.cast===11 && r.actor===4);
   const expected={"key":"bex_cosmic_horrors","item":false,"actor":4,"point":[9654,21147],"aim":null,"origin":[9654,21147],"at":39300,"cast":11,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9655,21147]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_cosmic_horrors','hits',{"at":67967,"views":[[67966,0,0,0],[67967,1,1,1],[68326,1,1,1],[68327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bex_cosmic_horrors" && r.at===67967 && r.actor===4 && r.target===5);
   const expected={"key":"bex_cosmic_horrors","actor":4,"at":67967,"target":5,"point":[10125,21411],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10126,21411]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_eldritch_grasp','casts',{"at":824567,"views":[[824566,0,0,0],[824567,1,1,1],[825326,1,1,1],[825327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bex_eldritch_grasp" && r.cast===2411 && r.actor===4);
   const expected={"key":"bex_eldritch_grasp","item":false,"actor":4,"point":[17047,17417],"aim":null,"origin":[17047,17417],"at":824567,"cast":2411,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17048,17417]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_eldritch_grasp','hits',{"at":861300,"views":[[861299,0,0,0],[861300,1,1,1],[861659,1,1,1],[861660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bex_eldritch_grasp" && r.at===861300 && r.actor===4 && r.target===9);
   const expected={"key":"bex_eldritch_grasp","actor":4,"at":861300,"target":9,"point":[19986,16222],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19987,16222]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_shriek','casts',{"at":90500,"views":[[90499,0,0,0],[90500,1,1,1],[91259,1,1,1],[91260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bex_shriek" && r.cast===94 && r.actor===4);
   const expected={"key":"bex_shriek","item":false,"actor":4,"point":[10405,21518],"aim":null,"origin":[10405,21518],"at":90500,"cast":94,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10406,21518]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bex_shriek','hits',{"at":92667,"views":[[92666,0,0,0],[92667,1,0,1],[93026,1,0,1],[93027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bex_shriek" && r.at===92667 && r.actor===4 && r.target===5);
   const expected={"key":"bex_shriek","actor":4,"at":92667,"target":5,"point":[11285,22119],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11286,22119]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165249190':[
  ['bex_tendril','badges',{"at":1487333,"views":[[1487332,0,0,0],[1487333,1,0,0],[1487599,1,0,0],[1487600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bex_tendril_slow");
   const status=statuses[0].find(s=>s.skill==="bex_tendril" && s.kind==="modifier_bex_tendril_slow" && s.from===1487.333);
   assert.ok(status);
   const interval={"from":1487.333,"end":1487.6,"target":0,"expectedEnd":1487.583,"kind":"modifier_bex_tendril_slow","skill":"bex_tendril","mask":15,"flags":0,"removed":1487.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bex_tendril_slow","skill":"bex_tendril","rank":5,"benefit":null};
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
