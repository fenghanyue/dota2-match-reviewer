// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166599844':[
  ['phantom_lancer_doppelwalk','casts',{"at":54467,"views":[[54466,0,0,0],[54467,1,0,0],[55226,1,0,0],[55227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="phantom_lancer_doppelwalk" && r.cast===21 && r.actor===8);
   const expected={"key":"phantom_lancer_doppelwalk","item":false,"actor":8,"point":[10696,21891],"aim":null,"origin":[10696,21891],"at":54467,"cast":21,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10697,21891]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_lancer_spirit_lance','casts',{"at":94400,"views":[[94399,0,0,0],[94400,1,0,1],[95159,1,0,1],[95160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="phantom_lancer_spirit_lance" && r.cast===53 && r.actor===8);
   const expected={"key":"phantom_lancer_spirit_lance","item":false,"actor":8,"point":[10861,21003],"aim":[10988,21091],"origin":[10861,21003],"at":94400,"cast":53,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10862,21003]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_lancer_spirit_lance','hits',{"at":94500,"views":[[94499,0,0,0],[94500,1,0,1],[94859,1,0,1],[94860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="phantom_lancer_spirit_lance" && r.at===94500 && r.actor===8 && r.target===3);
   const expected={"key":"phantom_lancer_spirit_lance","actor":8,"at":94500,"target":3,"point":[10988,21091],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10989,21091]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166799960':[
  ['phantom_lancer_juxtapose','casts',{"at":1706667,"views":[[1706666,0,0,0],[1706667,1,1,0],[1707426,1,1,0],[1707427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="phantom_lancer_juxtapose" && r.cast===1766 && r.actor===0);
   const expected={"key":"phantom_lancer_juxtapose","item":false,"actor":0,"point":[19105,13959],"aim":null,"origin":[19105,13959],"at":1706667,"cast":1766,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19106,13959]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['phantom_lancer_juxtapose','badges',{"at":3481467,"views":[[3481466,0,0,0],[3481467,1,1,0],[3489466,1,1,0],[3489467,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_phantom_lancer_juxtapose_invisibility");
   const status=statuses[3].find(s=>s.skill==="phantom_lancer_juxtapose" && s.kind==="modifier_phantom_lancer_juxtapose_invisibility" && s.from===3481.467);
   assert.ok(status);
   const interval={"from":3481.467,"end":3489.467,"target":3,"expectedEnd":3489.467,"kind":"modifier_phantom_lancer_juxtapose_invisibility","skill":"phantom_lancer_juxtapose","mask":5,"flags":0,"removed":3489.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"skill":"phantom_lancer_juxtapose","key":"modifier_phantom_lancer_juxtapose_invisibility","detail":"pl-invisible","rank":4};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_lancer_spirit_lance','badges',{"at":1298667,"views":[[1298666,0,0,0],[1298667,1,0,0],[1301666,1,0,0],[1301667,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_phantom_lancer_spirit_lance");
   const status=statuses[5].find(s=>s.skill==="phantom_lancer_spirit_lance" && s.kind==="modifier_phantom_lancer_spirit_lance" && s.from===1298.667);
   assert.ok(status);
   const interval={"from":1298.667,"end":1301.667,"target":5,"expectedEnd":1301.667,"kind":"modifier_phantom_lancer_spirit_lance","skill":"phantom_lancer_spirit_lance","mask":15,"flags":0,"removed":1301.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_phantom_lancer_spirit_lance","skill":"phantom_lancer_spirit_lance","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['phantom_lancer_spirit_lance','flights',{"at":4300,"views":[[4266,0,0,0],[4267,1,1,0],[4300,1,1,0],[4332,1,1,0],[4333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="phantom_lancer_spirit_lance" && r.cast===6 && r.handle===1073741834);
   const expected={"key":"phantom_lancer_spirit_lance","actor":3,"target":9,"attack":false,"head":[17145,11672],"tail":[17147,11639],"cast":6,"handle":1073741834,"from":4267,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741835}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
