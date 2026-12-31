// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249993':[
  ['warlock_rain_of_chaos','casts',{"at":515500,"views":[[515499,0,0,0],[515500,1,1,1],[516259,1,1,1],[516260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="warlock_rain_of_chaos" && r.cast===383 && r.actor===9);
   const expected={"key":"warlock_rain_of_chaos","item":false,"actor":9,"point":[10399,19543],"aim":null,"origin":[10399,19543],"at":515500,"cast":383,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10400,19543]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_upheaval','casts',{"at":15700,"views":[[15699,0,0,0],[15700,1,0,1],[16459,1,0,1],[16460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="warlock_upheaval" && r.cast===2 && r.actor===9);
   const expected={"key":"warlock_upheaval","item":false,"actor":9,"point":[20014,11826],"aim":null,"origin":[20014,11826],"at":15700,"cast":2,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20015,11826]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_upheaval','hits',{"at":16700,"views":[[16699,0,0,0],[16700,1,0,1],[17059,1,0,1],[17060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="warlock_upheaval" && r.at===16700 && r.actor===9 && r.target===4);
   const expected={"key":"warlock_upheaval","actor":9,"at":16700,"target":4,"point":[20827,11426],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20828,11426]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['warlock_fatal_bonds','badges',{"at":32500,"views":[[32499,0,0,0],[32500,1,1,1],[34299,1,1,1],[34300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_warlock_fatal_bonds");
   const status=statuses[0].find(s=>s.skill==="warlock_fatal_bonds" && s.kind==="modifier_warlock_fatal_bonds" && s.from===32.5);
   assert.ok(status);
   const interval={"from":32.5,"end":34.3,"target":0,"expectedEnd":50.5,"kind":"modifier_warlock_fatal_bonds","skill":"warlock_fatal_bonds","mask":15,"flags":0,"removed":34.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_warlock_fatal_bonds","skill":"warlock_fatal_bonds","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_golem_permanent_immolation','badges',{"at":622633,"views":[[622632,0,0,0],[622633,1,0,0],[624299,1,0,0],[624300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_warlock_golem_permanent_immolation_debuff");
   const status=statuses[0].find(s=>s.skill==="warlock_golem_permanent_immolation" && s.kind==="modifier_warlock_golem_permanent_immolation_debuff" && s.from===622.633 && s.auraSerial===19156);
   assert.ok(status);
   const interval={"from":622.633,"end":624.3,"target":0,"expectedEnd":623.133,"kind":"modifier_warlock_golem_permanent_immolation_debuff","skill":"warlock_golem_permanent_immolation","mask":15,"flags":8,"removed":624.3,"auraSerial":19156};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_warlock_golem_permanent_immolation_debuff","skill":"warlock_golem_permanent_immolation","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_rain_of_chaos','areas',{"at":622133,"views":[[622132,0,0,0],[622133,1,0,1],[622599,1,0,1],[622600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="warlock_rain_of_chaos" && r.cast===1410 && r.owner===15567469);
   const expected={"key":"warlock_rain_of_chaos","actor":6,"cast":1410,"owner":15567469,"point":[10123.8125,18891.166],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":622133};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_rain_of_chaos','badges',{"at":622633,"views":[[622632,0,0,0],[622633,1,1,1],[623432,1,1,1],[623433,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="warlock_rain_of_chaos" && s.kind==="modifier_stunned" && s.from===622.633);
   assert.ok(status);
   const interval={"from":622.633,"end":623.433,"target":0,"expectedEnd":623.433,"kind":"modifier_stunned","skill":"warlock_rain_of_chaos","mask":15,"flags":0,"removed":623.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"warlock_rain_of_chaos","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_shadow_word','badges',{"at":623933,"views":[[623932,0,0,0],[623933,1,1,1],[633932,1,0,1],[633933,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_warlock_shadow_word");
   const status=statuses[0].find(s=>s.skill==="warlock_shadow_word" && s.kind==="modifier_warlock_shadow_word" && s.from===623.933);
   assert.ok(status);
   const interval={"from":623.933,"end":633.933,"target":0,"expectedEnd":633.933,"kind":"modifier_warlock_shadow_word","skill":"warlock_shadow_word","mask":15,"flags":0,"removed":633.933};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_warlock_shadow_word","skill":"warlock_shadow_word","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_upheaval','areas',{"at":230633,"views":[[230632,0,0,0],[230633,1,0,1],[235799,1,0,1],[235800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="warlock_upheaval" && r.cast===498 && r.owner===0);
   const expected={"key":"warlock_upheaval","actor":6,"cast":498,"owner":0,"point":[11671.386,20679.033],"radius":575,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":0,"from":230633};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:576}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_upheaval','badges',{"at":373300,"views":[[373299,0,0,0],[373300,1,1,1],[374299,1,1,1],[374300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_warlock_upheaval");
   const status=statuses[0].find(s=>s.skill==="warlock_upheaval" && s.kind==="modifier_warlock_upheaval" && s.from===373.3);
   assert.ok(status);
   const interval={"from":373.3,"end":374.3,"target":0,"expectedEnd":374.3,"kind":"modifier_warlock_upheaval","skill":"warlock_upheaval","mask":15,"flags":0,"removed":375.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_warlock_upheaval","skill":"warlock_upheaval","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['warlock_upheaval','channels',{"at":233216,"views":[[230632,0,0,0],[230633,1,1,1],[233216,1,1,1],[235799,1,0,1],[235800,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="warlock_upheaval" && r.cast===498);
   const expected={"key":"warlock_upheaval","actor":6,"cast":498,"dest":null,"elapsed":2583,"normal":10000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:2584}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
