// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['muerta_the_calling','areas',{"at":657833,"views":[[657832,0,0,0],[657833,1,1,1],[662866,1,1,1],[662867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="muerta_the_calling" && r.cast===604 && r.owner===5802780);
   const expected={"key":"muerta_the_calling","actor":7,"cast":604,"owner":5802780,"point":[9942,18517.312],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_muerta_revenant","axis":null,"phase":0,"normal":-1000,"from":657833};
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
