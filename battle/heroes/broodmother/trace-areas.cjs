// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['broodmother_spawn_spiderlings','areas',{"at":629733,"views":[[629732,0,0,0],[629733,1,1,1],[639332,1,1,1],[639333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="broodmother_spawn_spiderlings" && r.cast===503 && r.owner===12224528);
   const expected={"key":"broodmother_spawn_spiderlings","actor":8,"cast":503,"owner":12224528,"point":[16051.5625,16057.5625],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_broodmother_spiderling","axis":null,"phase":0,"normal":40000,"from":629733};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['broodmother_spin_web','areas',{"at":36633,"views":[[36632,0,0,0],[36633,1,1,1],[210599,1,0,1],[210600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="broodmother_spin_web" && r.cast===15 && r.owner===2328984);
   const expected={"key":"broodmother_spin_web","actor":8,"cast":15,"owner":2328984,"point":[16628.781,15756.0625],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_broodmother_web","axis":null,"phase":0,"normal":-1000,"from":36633};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['broodmother_sticky_snare','areas',{"at":4699634,"views":[[4699633,0,0,0],[4699634,1,1,0],[4703499,1,1,0],[4703500,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="broodmother_sticky_snare" && r.cast===4365 && r.owner===9570340);
   const expected={"key":"broodmother_sticky_snare","actor":0,"cast":4365,"owner":9570340,"point":[24034.5,18854.281],"radius":0,"warning":false,"shape":2,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":4699634};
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
