// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['ice_shaman_incendiary_bomb','badges',{"at":1794133,"views":[[1794132,0,0,0],[1794133,1,0,0],[1802132,1,0,0],[1802133,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_ice_shaman_incendiary_bomb");
   const status=statuses[2].find(s=>s.skill==="ice_shaman_incendiary_bomb" && s.kind==="modifier_ice_shaman_incendiary_bomb" && s.from===1794.133);
   assert.ok(status);
   const interval={"from":1794.133,"end":1802.133,"target":2,"expectedEnd":1802.133,"kind":"modifier_ice_shaman_incendiary_bomb","skill":"ice_shaman_incendiary_bomb","mask":5,"flags":0,"removed":1802.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ice_shaman_incendiary_bomb","skill":"ice_shaman_incendiary_bomb","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ice_shaman_incendiary_bomb','flights',{"at":1794183,"views":[[1794132,0,0,0],[1794133,1,0,0],[1794183,1,0,0],[1794232,1,0,0],[1794233,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ice_shaman_incendiary_bomb" && r.cast===-1 && r.handle===1073752878);
   const expected={"key":"ice_shaman_incendiary_bomb","actor":-1,"target":2,"attack":false,"head":[11431,16315.776119402984],"tail":[11381,16321],"cast":-1,"handle":1073752878,"from":1794133,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073752879}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ice_shaman_incendiary_bomb','hits',{"at":1794133,"views":[[1794132,0,0,0],[1794133,1,0,0],[1794492,1,0,0],[1794493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ice_shaman_incendiary_bomb" && r.at===1794133 && r.actor===-1 && r.target===2);
   const expected={"key":"ice_shaman_incendiary_bomb","actor":-1,"at":1794133,"target":2,"point":[11479,16311],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11480,16311]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
