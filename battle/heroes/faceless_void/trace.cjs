// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['faceless_void_chronosphere','areas',{"at":867733,"views":[[867732,0,0,0],[867733,1,1,1],[871532,1,1,1],[871533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="faceless_void_chronosphere" && r.cast===1157 && r.owner===13977671);
   const expected={"key":"faceless_void_chronosphere","actor":5,"cast":1157,"owner":13977671,"point":[19264.5,17715.219],"radius":500,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":3750,"from":867733};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:501}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['faceless_void_chronosphere','badges',{"at":867733,"views":[[867732,0,0,0],[867733,1,1,1],[871599,1,1,1],[871600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_faceless_void_chronosphere_freeze");
   const status=statuses[0].find(s=>s.skill==="faceless_void_chronosphere" && s.kind==="modifier_faceless_void_chronosphere_freeze" && s.from===867.733);
   assert.ok(status);
   const interval={"from":867.733,"end":871.6,"target":0,"expectedEnd":867.833,"kind":"modifier_faceless_void_chronosphere_freeze","skill":"faceless_void_chronosphere","mask":15,"flags":24,"removed":871.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_faceless_void_chronosphere_freeze","skill":"faceless_void_chronosphere","rank":0,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['faceless_void_time_dilation','badges',{"at":868700,"views":[[868699,0,0,0],[868700,1,1,1],[872066,1,1,1],[872067,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_faceless_void_time_dilation_slow");
   const status=statuses[0].find(s=>s.skill==="faceless_void_time_dilation" && s.kind==="modifier_faceless_void_time_dilation_slow" && s.from===868.7);
   assert.ok(status);
   const interval={"from":868.7,"end":872.067,"target":0,"expectedEnd":874.7,"kind":"modifier_faceless_void_time_dilation_slow","skill":"faceless_void_time_dilation","mask":15,"flags":0,"removed":872.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_faceless_void_time_dilation_slow","skill":"faceless_void_time_dilation","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['faceless_void_time_lock','badges',{"at":871067,"views":[[871066,0,0,0],[871067,1,1,1],[871532,1,1,1],[871533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_faceless_void_timelock_freeze");
   const status=statuses[0].find(s=>s.skill==="faceless_void_time_lock" && s.kind==="modifier_faceless_void_timelock_freeze" && s.from===871.067);
   assert.ok(status);
   const interval={"from":871.067,"end":871.533,"target":0,"expectedEnd":871.533,"kind":"modifier_faceless_void_timelock_freeze","skill":"faceless_void_time_lock","mask":15,"flags":0,"removed":871.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_faceless_void_timelock_freeze","skill":"faceless_void_time_lock","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['faceless_void_time_walk','moves',{"at":124867,"views":[[124632,0,0,0],[124633,1,0,1],[124866,1,0,1],[124867,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="faceless_void_time_walk" && r.cast===90 && r.actor===5);
   const expected={"key":"faceless_void_time_walk","cast":90,"origin":[10653,20412],"dest":[11230,20733],"actor":5,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[10654,20412]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['faceless_void_chronosphere','casts',{"at":867733,"views":[[867732,0,0,0],[867733,1,1,1],[868492,1,1,1],[868493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="faceless_void_chronosphere" && r.cast===1157 && r.actor===5);
   const expected={"key":"faceless_void_chronosphere","item":false,"actor":5,"point":[19342,18165],"aim":null,"origin":[19342,18165],"at":867733,"cast":1157,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19343,18165]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['faceless_void_time_walk','casts',{"at":124633,"views":[[124632,0,0,0],[124633,1,0,1],[125392,1,0,1],[125393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="faceless_void_time_walk" && r.cast===90 && r.actor===5);
   const expected={"key":"faceless_void_time_walk","item":false,"actor":5,"point":[10695.850746268658,20435.641791044774],"aim":null,"origin":[10740,20460],"at":124633,"cast":90,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10741,20460]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['faceless_void_time_walk','badges',{"at":2701334,"views":[[2701333,0,0,0],[2701334,1,1,1],[2702833,1,1,1],[2702834,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_faceless_void_time_walk_shardbuff");
   const status=statuses[8].find(s=>s.skill==="faceless_void_time_walk" && s.kind==="modifier_faceless_void_time_walk_shardbuff" && s.from===2701.334);
   assert.ok(status);
   const interval={"from":2701.334,"end":2702.834,"target":8,"expectedEnd":2702.834,"kind":"modifier_faceless_void_time_walk_shardbuff","skill":"faceless_void_time_walk","mask":15,"flags":0,"removed":2702.834};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_faceless_void_time_walk_shardbuff","skill":"faceless_void_time_walk","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['faceless_void_time_walk_reverse','moves',{"at":2751767,"views":[[2751433,0,0,0],[2751434,1,0,1],[2751766,1,0,1],[2751767,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="faceless_void_time_walk_reverse" && r.cast===4853 && r.actor===8);
   const expected={"key":"faceless_void_time_walk_reverse","cast":4853,"origin":[16070,10110],"dest":[15409,10721],"actor":8,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[16071,10110]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
