// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['shadow_shaman_ether_shock','casts',{"at":123700,"views":[[123699,0,0,0],[123700,1,1,1],[124459,1,1,1],[124460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_shaman_ether_shock" && r.cast===68 && r.actor===7);
   const expected={"key":"shadow_shaman_ether_shock","item":false,"actor":7,"point":[10122,21277],"aim":[10136,20824],"origin":[10122,21277],"at":123700,"cast":68,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10123,21277]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_ether_shock','hits',{"at":123700,"views":[[123699,0,0,0],[123700,1,1,1],[124059,1,1,1],[124060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shadow_shaman_ether_shock" && r.at===123700 && r.actor===7 && r.target===4);
   const expected={"key":"shadow_shaman_ether_shock","actor":7,"at":123700,"target":4,"point":[10044,20913],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10045,20913]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_mass_serpent_ward','casts',{"at":788767,"views":[[788766,0,0,0],[788767,1,1,1],[789526,1,1,1],[789527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_shaman_mass_serpent_ward" && r.cast===645 && r.actor===7);
   const expected={"key":"shadow_shaman_mass_serpent_ward","item":false,"actor":7,"point":[17307,16350],"aim":null,"origin":[17307,16350],"at":788767,"cast":645,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17308,16350]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_shackles','casts',{"at":132400,"views":[[132399,0,0,0],[132400,1,1,1],[133159,1,1,1],[133160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_shaman_shackles" && r.cast===72 && r.actor===7);
   const expected={"key":"shadow_shaman_shackles","item":false,"actor":7,"point":[10867,20953],"aim":[11029,20513],"origin":[10867,20953],"at":132400,"cast":72,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10868,20953]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_urnaconda','casts',{"at":2296400,"views":[[2296399,0,0,0],[2296400,1,1,1],[2297159,1,1,1],[2297160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_shaman_urnaconda" && r.cast===2323 && r.actor===7);
   const expected={"key":"shadow_shaman_urnaconda","item":false,"actor":7,"point":[13060,13330],"aim":null,"origin":[13060,13330],"at":2296400,"cast":2323,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13061,13330]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_urnaconda','hits',{"at":2296900,"views":[[2296899,0,0,0],[2296900,1,1,1],[2297259,1,1,1],[2297260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shadow_shaman_urnaconda" && r.at===2296900 && r.actor===7 && r.target===4);
   const expected={"key":"shadow_shaman_urnaconda","actor":7,"at":2296900,"target":4,"point":[12904,12504],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12905,12504]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_voodoo','casts',{"at":828233,"views":[[828232,0,0,0],[828233,1,1,1],[828992,1,1,1],[828993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="shadow_shaman_voodoo" && r.cast===683 && r.actor===7);
   const expected={"key":"shadow_shaman_voodoo","item":false,"actor":7,"point":[13948,15139],"aim":[14113,15223],"origin":[13948,15139],"at":828233,"cast":683,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13949,15139]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399965':[
  ['shadow_shaman_fowl_play','badges',{"at":606133,"views":[[606132,0,0,0],[606133,1,0,1],[609266,1,0,1],[609267,0,0,0]],"slot":9},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(9)||[]).filter(r=>r.key==="modifier_shadow_shaman_self_hex");
   const status=statuses[9].find(s=>s.skill==="shadow_shaman_fowl_play" && s.kind==="modifier_shadow_shaman_self_hex" && s.from===606.133);
   assert.ok(status);
   const interval={"from":606.133,"end":609.267,"target":9,"expectedEnd":609.233,"kind":"modifier_shadow_shaman_self_hex","skill":"shadow_shaman_fowl_play","mask":15,"flags":0,"removed":609.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_shaman_self_hex","skill":"shadow_shaman_fowl_play","rank":4,"benefit":true,"detail":"ss-status"};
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
 '9169723650':[
  ['shadow_shaman_mass_serpent_ward','areas',{"at":679233,"views":[[679232,0,0,0],[679233,1,0,1],[724199,1,0,1],[724200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="shadow_shaman_mass_serpent_ward" && r.cast===682 && r.owner===9388286);
   const expected={"key":"shadow_shaman_mass_serpent_ward","actor":8,"cast":682,"owner":9388286,"point":[20814.344,10043.1875],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_shadow_shaman_ward_1","axis":null,"phase":0,"normal":45000,"from":679233};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_shackles','badges',{"at":1845467,"views":[[1845466,0,0,0],[1845467,1,1,1],[1846732,1,1,1],[1846733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_shadow_shaman_shackles");
   const status=statuses[0].find(s=>s.skill==="shadow_shaman_shackles" && s.kind==="modifier_shadow_shaman_shackles" && s.from===1845.467);
   assert.ok(status);
   const interval={"from":1845.467,"end":1846.733,"target":0,"expectedEnd":1849.667,"kind":"modifier_shadow_shaman_shackles","skill":"shadow_shaman_shackles","mask":15,"flags":0,"removed":1846.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_shaman_shackles","skill":"shadow_shaman_shackles","rank":1,"benefit":false,"detail":"ss-status"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_shackles','channels',{"at":123083,"views":[[121899,0,0,0],[121900,1,1,1],[123083,1,1,1],[124266,1,1,1],[124267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="shadow_shaman_shackles" && r.cast===61);
   const expected={"key":"shadow_shaman_shackles","actor":8,"cast":61,"dest":null,"elapsed":1183,"normal":2400,"target":3,"targetHandle":1901966};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1184}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_urnaconda','areas',{"at":1851333,"views":[[1851332,0,0,0],[1851333,1,0,1],[1851607,1,0,1],[1851608,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="shadow_shaman_urnaconda" && r.cast===2845 && r.owner===0);
   const expected={"key":"shadow_shaman_urnaconda","actor":8,"cast":2845,"owner":0,"point":[17810.092,13254.302],"radius":225,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:226}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_urnaconda','flights',{"at":1850866,"views":[[1850399,0,0,0],[1850400,1,0,1],[1850866,1,0,1],[1851332,1,0,1],[1851333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="shadow_shaman_urnaconda" && r.cast===2845 && r.handle===23621);
   const expected={"key":"shadow_shaman_urnaconda","actor":8,"target":-1,"attack":false,"head":[18195.4020966,13476.0266075],"tail":[18393.420072599998,13589.9753075],"cast":2845,"handle":23621,"from":1850400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:23622}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shadow_shaman_voodoo','badges',{"at":1842600,"views":[[1842599,0,0,0],[1842600,1,1,1],[1845532,1,1,1],[1845533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_shadow_shaman_voodoo");
   const status=statuses[0].find(s=>s.skill==="shadow_shaman_voodoo" && s.kind==="modifier_shadow_shaman_voodoo" && s.from===1842.6);
   assert.ok(status);
   const interval={"from":1842.6,"end":1845.533,"target":0,"expectedEnd":1845.5,"kind":"modifier_shadow_shaman_voodoo","skill":"shadow_shaman_voodoo","mask":15,"flags":4,"removed":1845.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shadow_shaman_voodoo","skill":"shadow_shaman_voodoo","rank":1,"benefit":false,"detail":"ss-status"};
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
