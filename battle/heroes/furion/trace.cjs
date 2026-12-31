// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['furion_force_of_nature','areas',{"at":299800,"views":[[299799,0,0,0],[299800,1,1,1],[322866,1,1,1],[322867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="furion_force_of_nature" && r.cast===250 && r.owner===8341804);
   const expected={"key":"furion_force_of_nature","actor":3,"cast":250,"owner":8341804,"point":[10635.719,20975.25],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_furion_treant","axis":null,"phase":0,"normal":50000,"from":299800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['furion_teleportation','badges',{"at":206833,"views":[[206832,0,0,0],[206833,1,1,0],[209832,1,1,0],[209833,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_teleporting");
   const status=statuses[3].find(s=>s.skill==="furion_teleportation" && s.kind==="modifier_teleporting" && s.from===206.833);
   assert.ok(status);
   const interval={"from":206.833,"end":209.833,"target":3,"expectedEnd":209.833,"kind":"modifier_teleporting","skill":"furion_teleportation","mask":5,"flags":0,"removed":209.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_teleporting","skill":"furion_teleportation","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['furion_wrath_of_nature','areas',{"at":474967,"views":[[474966,0,0,0],[474967,1,1,0],[478399,1,1,0],[478400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="furion_wrath_of_nature" && r.cast===464 && r.owner===12339651);
   const expected={"key":"furion_wrath_of_nature","actor":3,"cast":464,"owner":12339651,"point":[10026.057,20313.318],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":474967};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['furion_wrath_of_nature','badges',{"at":477067,"views":[[477066,0,0,0],[477067,1,1,0],[477099,1,1,0],[477100,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_furion_wrathofnature_buff_counter");
   const status=statuses[3].find(s=>s.skill==="furion_wrath_of_nature" && s.kind==="modifier_furion_wrathofnature_buff_counter" && s.from===477.067);
   assert.ok(status);
   const interval={"from":477.067,"end":477.1,"target":3,"expectedEnd":null,"kind":"modifier_furion_wrathofnature_buff_counter","skill":"furion_wrath_of_nature","mask":5,"flags":0,"removed":477.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_furion_wrathofnature_buff_counter","skill":"furion_wrath_of_nature","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['furion_force_of_nature','casts',{"at":299800,"views":[[299799,0,0,0],[299800,1,1,1],[300559,1,1,1],[300560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="furion_force_of_nature" && r.cast===250 && r.actor===3);
   const expected={"key":"furion_force_of_nature","item":false,"actor":3,"point":[10920,20759],"aim":null,"origin":[10920,20759],"at":299800,"cast":250,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10921,20759]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['furion_teleportation','casts',{"at":209833,"views":[[209832,0,0,0],[209833,1,1,0],[210592,1,1,0],[210593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="furion_teleportation" && r.cast===159 && r.actor===3);
   const expected={"key":"furion_teleportation","item":false,"actor":3,"point":[10757,22885],"aim":null,"origin":[10757,22885],"at":209833,"cast":159,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10758,22885]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['furion_wrath_of_nature','casts',{"at":474967,"views":[[474966,0,0,0],[474967,1,1,1],[475726,1,1,1],[475727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="furion_wrath_of_nature" && r.cast===464 && r.actor===3);
   const expected={"key":"furion_wrath_of_nature","item":false,"actor":3,"point":[10125,20516],"aim":null,"origin":[10125,20516],"at":474967,"cast":464,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10126,20516]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['furion_wrath_of_nature','hits',{"at":475867,"views":[[475866,0,0,0],[475867,1,1,1],[476226,1,1,1],[476227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="furion_wrath_of_nature" && r.at===475867 && r.actor===3 && r.target===9);
   const expected={"key":"furion_wrath_of_nature","actor":3,"at":475867,"target":9,"point":[16679,16583],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16680,16583]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['furion_curse_of_the_forest','badges',{"at":1686500,"views":[[1686499,0,0,0],[1686500,1,1,1],[1689866,1,1,1],[1689867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_furion_curse_of_the_forest");
   const status=statuses[5].find(s=>s.skill==="furion_curse_of_the_forest" && s.kind==="modifier_furion_curse_of_the_forest" && s.from===1686.5);
   assert.ok(status);
   const interval={"from":1686.5,"end":1689.867,"target":5,"expectedEnd":1691.5,"kind":"modifier_furion_curse_of_the_forest","skill":"furion_curse_of_the_forest","mask":15,"flags":0,"removed":1689.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_furion_curse_of_the_forest","skill":"furion_curse_of_the_forest","rank":5,"benefit":null};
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
