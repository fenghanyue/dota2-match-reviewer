// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249993':[
  ['slark_essence_shift','badges',{"at":47233,"views":[[47232,0,0,0],[47233,1,1,1],[59732,1,1,1],[59733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_slark_essence_shift_debuff_counter");
   const status=statuses[0].find(s=>s.skill==="slark_essence_shift" && s.kind==="modifier_slark_essence_shift_debuff_counter" && s.from===47.233);
   assert.ok(status);
   const interval={"from":47.233,"end":59.733,"target":0,"expectedEnd":59.733,"kind":"modifier_slark_essence_shift_debuff_counter","skill":"slark_essence_shift","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slark_essence_shift_debuff_counter","skill":"slark_essence_shift","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_essence_shift','innates',{"at":47200,"views":[[47199,1,0,1],[47200,1,0,1],[59732,1,0,1],[59733,1,0,1]],"slot":6},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(6,ms/1000,side).filter(r=>r.key==="slark_essence_shift");
   const expected={"key":"slark_essence_shift"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":345,"at":47.2,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_pounce','badges',{"at":96233,"views":[[96232,0,0,0],[96233,1,1,1],[98732,1,1,1],[98733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_slark_pounce_leash");
   const status=statuses[0].find(s=>s.skill==="slark_pounce" && s.kind==="modifier_slark_pounce_leash" && s.from===96.233);
   assert.ok(status);
   const interval={"from":96.233,"end":98.733,"target":0,"expectedEnd":98.733,"kind":"modifier_slark_pounce_leash","skill":"slark_pounce","mask":15,"flags":0,"removed":98.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slark_pounce_leash","skill":"slark_pounce","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_pounce','moves',{"at":96200,"views":[[95866,0,0,0],[95867,1,0,1],[96199,1,0,1],[96200,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="slark_pounce" && r.cast===52 && r.actor===6);
   const expected={"key":"slark_pounce","cast":52,"origin":[11681,21105],"dest":[11867,20781],"actor":6,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[11682,21105]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_saltwater_shiv','badges',{"at":47233,"views":[[47232,0,0,0],[47233,1,1,1],[59232,1,1,1],[59233,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_slark_saltwater_shiv_effect");
   const status=statuses[0].find(s=>s.skill==="slark_saltwater_shiv" && s.kind==="modifier_slark_saltwater_shiv_effect" && s.from===47.233);
   assert.ok(status);
   const interval={"from":47.233,"end":59.233,"target":0,"expectedEnd":59.233,"kind":"modifier_slark_saltwater_shiv_effect","skill":"slark_saltwater_shiv","mask":15,"flags":0,"removed":59.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slark_saltwater_shiv_effect","skill":"slark_saltwater_shiv","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_shadow_dance','badges',{"at":653033,"views":[[653032,0,0,0],[653033,1,0,1],[654366,1,0,1],[654367,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_slark_shadow_dance_passive_regen");
   const status=statuses[6].find(s=>s.skill==="slark_shadow_dance" && s.kind==="modifier_slark_shadow_dance_passive_regen" && s.from===653.033);
   assert.ok(status);
   const interval={"from":653.033,"end":654.367,"target":6,"expectedEnd":null,"kind":"modifier_slark_shadow_dance_passive_regen","skill":"slark_shadow_dance","mask":10,"flags":0,"removed":654.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slark_shadow_dance_passive_regen","skill":"slark_shadow_dance","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_pounce','casts',{"at":95867,"views":[[95866,0,0,0],[95867,1,1,1],[96626,1,1,1],[96627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="slark_pounce" && r.cast===52 && r.actor===6);
   const expected={"key":"slark_pounce","item":false,"actor":6,"point":[11712.233082706767,21050.593984962405],"aim":null,"origin":[11712,21051],"at":95867,"cast":52,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11713,21051]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['slark_depth_shroud','areas',{"at":1354800,"views":[[1354799,0,0,0],[1354800,1,0,1],[1356799,1,0,1],[1356800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="slark_depth_shroud" && r.cast===1326 && r.owner===8128862);
   const expected={"key":"slark_depth_shroud","actor":9,"cast":1326,"owner":8128862,"point":[19335.75,17558.938],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":2000,"from":1354800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_depth_shroud','badges',{"at":2475167,"views":[[2475166,0,0,0],[2475167,1,0,1],[2475266,1,0,1],[2475267,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_slark_depth_shroud");
   const status=statuses[7].find(s=>s.skill==="slark_depth_shroud" && s.kind==="modifier_slark_depth_shroud" && s.from===2475.167 && s.auraSerial===235449);
   assert.ok(status);
   const interval={"from":2475.167,"end":2475.267,"target":7,"expectedEnd":2475.217,"kind":"modifier_slark_depth_shroud","skill":"slark_depth_shroud","mask":15,"flags":8,"removed":2475.267,"auraSerial":235449};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slark_depth_shroud","skill":"slark_depth_shroud","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slark_depth_shroud','casts',{"at":1354800,"views":[[1354799,0,0,0],[1354800,1,0,1],[1355559,1,0,1],[1355560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="slark_depth_shroud" && r.cast===1326 && r.actor===9);
   const expected={"key":"slark_depth_shroud","item":false,"actor":9,"point":[19237,17556],"aim":null,"origin":[19237,17556],"at":1354800,"cast":1326,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19238,17556]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
