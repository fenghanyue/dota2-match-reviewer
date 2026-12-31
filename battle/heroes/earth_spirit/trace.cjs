// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522945':[
  ['earth_spirit_boulder_smash','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="earth_spirit_boulder_smash" && r.cast===1486 && r.actor===1);
   const expected={"key":"earth_spirit_boulder_smash","cast":1486,"origin":[15135,15496],"dest":[15171,16185],"actor":1,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(1286967);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15136,15496]}),assert.AssertionError);
   const views=[[1286166,0,0,0],[1286167,1,1,1],[1286966,0,0,0],[1286967,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_geomagnetic_grip','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="earth_spirit_geomagnetic_grip" && r.cast===1475 && r.actor===7);
   const expected={"key":"earth_spirit_geomagnetic_grip","cast":1475,"origin":[15295,15560],"dest":[15645,15538],"actor":7,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(1281967);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15296,15560]}),assert.AssertionError);
   const views=[[1281366,0,0,0],[1281367,1,1,1],[1281966,1,1,1],[1281967,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_magnetize','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="earth_spirit_magnetize" && r.cast===834 && r.owner===12321053);
   const expected={"key":"earth_spirit_magnetize","actor":6,"cast":834,"owner":12321053,"point":[21811.121,11736.842],"radius":350,"impact":true,"phase":0,"from":801200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(801200);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   const views=[[801199,0,0,0],[801200,1,1,1],[801474,1,1,1],[801475,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_petrify','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="earth_spirit_petrify" && r.cast===2976 && r.owner===12321053);
   const expected={"key":"earth_spirit_petrify","actor":6,"cast":2976,"owner":12321053,"point":[23082.908,15935.48],"radius":450,"impact":true,"phase":0,"from":2305367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(2305367);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:451}),assert.AssertionError);
   const views=[[2305366,0,0,0],[2305367,1,0,1],[2305641,1,0,1],[2305642,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_stone_caller','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="earth_spirit_stone_caller" && r.cast===13 && r.owner===10176248);
   const expected={"key":"earth_spirit_stone_caller","actor":6,"cast":13,"owner":10176248,"point":[22359.25,11558.1875],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_earth_spirit_stone","axis":null,"phase":0,"normal":60000,"from":39933};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(39933);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[39932,0,0,0],[39933,1,1,1],[39999,1,1,1],[40000,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
