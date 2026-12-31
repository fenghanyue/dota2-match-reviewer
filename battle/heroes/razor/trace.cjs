// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['razor_plasma_field','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="razor_plasma_field" && r.cast===42 && r.owner===12552300);
   const expected={"key":"razor_plasma_field","cast":42,"actor":4,"owner":12552300,"point":[10364.44776119403,20866.86567164179],"radius":0,"from":106433};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(106433);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[106432,0,0,0],[106433,1,1,1],[108999,1,1,1],[109000,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['razor_storm_surge','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_razor_storm_surge_slow");
   const status=statuses[5].find(s=>s.skill==="razor_storm_surge" && s.kind==="modifier_razor_storm_surge_slow" && s.from===1124.467);
   assert.ok(status);
   const interval={"from":1124.467,"end":1125.467,"target":5,"expectedEnd":1125.467,"kind":"modifier_razor_storm_surge_slow","skill":"razor_storm_surge","mask":15,"flags":0,"removed":1125.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_razor_storm_surge_slow","skill":"razor_storm_surge","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1124467);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1124466,0,0,0],[1124467,1,1,1],[1125466,1,1,1],[1125467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
