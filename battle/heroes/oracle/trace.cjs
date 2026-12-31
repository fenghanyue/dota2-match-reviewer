// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['oracle_false_promise','badges',{"at":2308500,"views":[[2308499,0,0,0],[2308500,1,1,1],[2318499,1,1,1],[2318500,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_oracle_false_promise_timer");
   const status=statuses[0].find(s=>s.skill==="oracle_false_promise" && s.kind==="modifier_oracle_false_promise_timer" && s.from===2308.5);
   assert.ok(status);
   const interval={"from":2308.5,"end":2318.5,"target":0,"expectedEnd":2318.5,"kind":"modifier_oracle_false_promise_timer","skill":"oracle_false_promise","mask":15,"flags":0,"removed":2318.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_oracle_false_promise_timer","skill":"oracle_false_promise","rank":4,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_fates_edict','badges',{"at":537467,"views":[[537466,0,0,0],[537467,1,1,1],[540966,1,1,1],[540967,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_oracle_fates_edict");
   const status=statuses[2].find(s=>s.skill==="oracle_fates_edict" && s.kind==="modifier_oracle_fates_edict" && s.from===537.467);
   assert.ok(status);
   const interval={"from":537.467,"end":540.967,"target":2,"expectedEnd":540.967,"kind":"modifier_oracle_fates_edict","skill":"oracle_fates_edict","mask":15,"flags":0,"removed":540.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_oracle_fates_edict","skill":"oracle_fates_edict","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_fortunes_end','badges',{"at":3567,"views":[[3566,0,0,0],[3567,1,1,1],[4832,1,1,0],[4833,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_oracle_fortunes_end_purge");
   const status=statuses[5].find(s=>s.skill==="oracle_fortunes_end" && s.kind==="modifier_oracle_fortunes_end_purge" && s.from===3.567);
   assert.ok(status);
   const interval={"from":3.567,"end":4.833,"target":5,"expectedEnd":4.8236773,"kind":"modifier_oracle_fortunes_end_purge","skill":"oracle_fortunes_end","mask":15,"flags":2,"removed":4.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_oracle_fortunes_end_purge","skill":"oracle_fortunes_end","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_fortunes_end','channels',{"at":2416,"views":[[2099,0,0,0],[2100,1,1,1],[2416,1,1,1],[2732,1,1,1],[2733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="oracle_fortunes_end" && r.cast===0);
   const expected={"key":"oracle_fortunes_end","actor":3,"cast":0,"dest":null,"elapsed":316,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:317}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_fortunes_end','flights',{"at":3216,"views":[[2732,0,0,0],[2733,1,0,0],[3216,1,0,0],[3699,1,0,0],[3700,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="oracle_fortunes_end" && r.cast===0 && r.handle===1073741842);
   const expected={"key":"oracle_fortunes_end","actor":3,"target":5,"attack":false,"head":[14905.007518796992,17554.285714285714],"tail":[14690.007518796992,17535.187969924813],"cast":0,"handle":1073741842,"from":2733,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741843}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_purifying_flames','badges',{"at":633533,"views":[[633532,0,0,0],[633533,1,1,0],[636566,1,1,0],[636567,1,1,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_oracle_purifying_flames");
   const status=statuses[0].find(s=>s.skill==="oracle_purifying_flames" && s.kind==="modifier_oracle_purifying_flames" && s.from===633.533);
   assert.ok(status);
   const interval={"from":633.533,"end":636.567,"target":0,"expectedEnd":643.533,"kind":"modifier_oracle_purifying_flames","skill":"oracle_purifying_flames","mask":5,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_oracle_purifying_flames","skill":"oracle_purifying_flames","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_fortunes_end','casts',{"at":2100,"views":[[2099,0,0,0],[2100,1,1,1],[2859,1,1,1],[2860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="oracle_fortunes_end" && r.cast===0 && r.actor===3);
   const expected={"key":"oracle_fortunes_end","item":false,"actor":3,"point":[14327,17521],"aim":[15015,17540],"origin":[14327,17521],"at":2100,"cast":0,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14328,17521]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_fortunes_end','hits',{"at":3567,"views":[[3566,0,0,0],[3567,1,1,1],[3926,1,1,1],[3927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="oracle_fortunes_end" && r.at===3567 && r.actor===3 && r.target===6);
   const expected={"key":"oracle_fortunes_end","actor":3,"at":3567,"target":6,"point":[15559,17517],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15560,17517]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165841397':[
  ['oracle_rain_of_destiny','areas',{"at":1855133,"views":[[1855132,0,0,0],[1855133,1,1,1],[1865166,1,1,1],[1865167,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="oracle_rain_of_destiny" && r.cast===1943 && r.owner===7736224);
   const expected={"key":"oracle_rain_of_destiny","actor":7,"cast":1943,"owner":7736224,"point":[14826.219,12685.281],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":10000,"from":1855133};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_rain_of_destiny','badges',{"at":1863867,"views":[[1863866,0,0,0],[1863867,1,1,0],[1865632,1,1,0],[1865633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_oracle_rain_of_destiny");
   const status=statuses[0].find(s=>s.skill==="oracle_rain_of_destiny" && s.kind==="modifier_oracle_rain_of_destiny" && s.from===1863.867 && s.auraSerial===77243);
   assert.ok(status);
   const interval={"from":1863.867,"end":1865.633,"target":0,"expectedEnd":1864.367,"kind":"modifier_oracle_rain_of_destiny","skill":"oracle_rain_of_destiny","mask":15,"flags":8,"removed":1865.633,"auraSerial":77243};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_oracle_rain_of_destiny","skill":"oracle_rain_of_destiny","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_rain_of_destiny','casts',{"at":1855133,"views":[[1855132,0,0,0],[1855133,1,1,1],[1855892,1,1,1],[1855893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="oracle_rain_of_destiny" && r.cast===1943 && r.actor===7);
   const expected={"key":"oracle_rain_of_destiny","item":false,"actor":7,"point":[14761,12828],"aim":null,"origin":[14761,12828],"at":1855133,"cast":1943,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14762,12828]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['oracle_rain_of_destiny','hits',{"at":1855133,"views":[[1855132,0,0,0],[1855133,1,1,1],[1855492,1,1,1],[1855493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="oracle_rain_of_destiny" && r.at===1855133 && r.actor===7 && r.target===3);
   const expected={"key":"oracle_rain_of_destiny","actor":7,"at":1855133,"target":3,"point":[15050,12697],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15051,12697]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
