// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9168299964':[
  ['wisp_overcharge','badges',{"at":605767,"views":[[605766,0,0,0],[605767,1,1,1],[612766,1,1,1],[612767,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_wisp_overcharge");
   const status=statuses[0].find(s=>s.skill==="wisp_overcharge" && s.kind==="modifier_wisp_overcharge" && s.from===605.767);
   assert.ok(status);
   const interval={"from":605.767,"end":612.767,"target":0,"expectedEnd":null,"kind":"modifier_wisp_overcharge","skill":"wisp_overcharge","mask":15,"flags":0,"removed":612.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_wisp_overcharge","skill":"wisp_overcharge","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['wisp_overcharge','casts',{"at":204433,"views":[[204432,0,0,0],[204433,1,1,1],[205192,1,1,1],[205193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="wisp_overcharge" && r.cast===72 && r.actor===4);
   const expected={"key":"wisp_overcharge","item":false,"actor":4,"point":[22319.641791044774,11331.597014925374],"aim":null,"origin":[22313,11322],"at":204433,"cast":72,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22314,11322]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['wisp_relocate','badges',{"at":654133,"views":[[654132,0,0,0],[654133,1,1,1],[657632,1,1,0],[657633,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_teleporting");
   const status=statuses[4].find(s=>s.skill==="wisp_relocate" && s.kind==="modifier_teleporting" && s.from===654.133);
   assert.ok(status);
   const interval={"from":654.133,"end":657.633,"target":4,"expectedEnd":657.633,"kind":"modifier_teleporting","skill":"wisp_relocate","mask":15,"flags":0,"removed":657.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_teleporting","skill":"wisp_relocate","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['wisp_spirits','badges',{"at":1325367,"views":[[1325366,0,0,0],[1325367,1,1,1],[1340366,1,1,0],[1340367,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_wisp_spirits");
   const status=statuses[4].find(s=>s.skill==="wisp_spirits" && s.kind==="modifier_wisp_spirits" && s.from===1325.367);
   assert.ok(status);
   const interval={"from":1325.367,"end":1340.367,"target":4,"expectedEnd":1340.367,"kind":"modifier_wisp_spirits","skill":"wisp_spirits","mask":15,"flags":0,"removed":1340.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_wisp_spirits","skill":"wisp_spirits","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['wisp_spirits','casts',{"at":1325367,"views":[[1325366,0,0,0],[1325367,1,1,1],[1326126,1,1,1],[1326127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="wisp_spirits" && r.cast===1405 && r.actor===4);
   const expected={"key":"wisp_spirits","item":false,"actor":4,"point":[13288.477611940298,13925.65671641791],"aim":null,"origin":[13290,13915],"at":1325367,"cast":1405,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13291,13915]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['wisp_tether','badges',{"at":604967,"views":[[604966,0,0,0],[604967,1,1,0],[629099,1,1,0],[629100,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_wisp_tether_haste");
   const status=statuses[0].find(s=>s.skill==="wisp_tether" && s.kind==="modifier_wisp_tether_haste" && s.from===604.967);
   assert.ok(status);
   const interval={"from":604.967,"end":629.1,"target":0,"expectedEnd":null,"kind":"modifier_wisp_tether_haste","skill":"wisp_tether","mask":15,"flags":0,"removed":629.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_wisp_tether_haste","skill":"wisp_tether","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['wisp_tether','casts',{"at":71833,"views":[[71832,0,0,0],[71833,1,1,1],[72592,1,1,1],[72593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="wisp_tether" && r.cast===23 && r.actor===4);
   const expected={"key":"wisp_tether","item":false,"actor":4,"point":[21563,10386],"aim":null,"origin":[21563,10386],"at":71833,"cast":23,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21564,10386]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['wisp_tether_break','casts',{"at":572300,"views":[[572299,0,0,0],[572300,1,1,0],[573059,1,1,0],[573060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="wisp_tether_break" && r.cast===381 && r.actor===4);
   const expected={"key":"wisp_tether_break","item":false,"actor":4,"point":[19415.27067669173,8247.827067669174],"aim":null,"origin":[19418,8258],"at":572300,"cast":381,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19419,8258]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
