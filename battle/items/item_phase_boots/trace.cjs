// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_phase_boots','badges',{"at":2108566,"views":[[2105566,0,0,0],[2105567,0,0,0],[2108566,1,0,1],[2108567,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_item_phase_boots_active");
   const status=statuses[6].find(s=>s.skill==="item_phase_boots" && s.kind==="modifier_item_phase_boots_active" && s.from===2105.567);
   assert.ok(status);
   const interval={"from":2105.567,"end":2108.567,"target":6,"expectedEnd":2108.567,"kind":"modifier_item_phase_boots_active","skill":"item_phase_boots","mask":10,"flags":0,"removed":2108.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_phase_boots_active","skill":"item_phase_boots","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_phase_boots','casts',{"at":2105567,"views":[[2105566,0,0,0],[2105567,1,0,1],[2107016,1,0,1],[2107017,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_phase_boots" && r.cast===3100 && r.actor===6);
   const expected={"key":"item_phase_boots","item":true,"actor":6,"point":[23010,22117],"aim":null,"origin":[23010,22117],"at":2105567,"cast":3100,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23011,22117]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_phase_boots','areas',{"at":738533,"views":[[738532,0,0,0],[738533,1,0,0],[741532,1,0,0],[741533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_phase_boots" && r.cast===678 && r.owner===2458237);
   const expected={"key":"item_phase_boots","actor":-1,"cast":678,"owner":2458237,"point":[15350.9375,19679.781],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":3000,"from":738533};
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
