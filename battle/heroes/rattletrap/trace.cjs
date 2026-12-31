// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['rattletrap_hookshot','areas',{"at":661100,"views":[[661099,0,0,0],[661100,1,0,1],[661374,1,0,1],[661375,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="rattletrap_hookshot" && r.cast===1868 && r.owner===2016607);
   const expected={"key":"rattletrap_hookshot","actor":7,"cast":1868,"from":661100,"owner":2016607,"point":[15263.524,15324.226],"radius":0,"impact":true,"target":2,"ally":false,"unitKey":"nevermore","phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_hookshot','flights',{"at":661016,"views":[[660932,0,0,0],[660933,1,0,1],[661016,1,0,1],[661099,1,0,1],[661100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="rattletrap_hookshot" && r.cast===1868 && r.handle===5244);
   const expected={"key":"rattletrap_hookshot","actor":7,"target":-1,"attack":false,"head":[15783.055084399999,15030.963561300001],"tail":[16077.668,14877.904],"cast":1868,"handle":5244,"from":660933,"targetHandle":0,"origin":[16077.668,14877.904]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:5245}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_hookshot','moves',{"at":661333,"views":[[661099,0,0,0],[661100,1,0,1],[661332,1,0,1],[661333,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="rattletrap_hookshot" && r.cast===1868 && r.actor===7);
   const expected={"key":"rattletrap_hookshot","cast":1868,"origin":[16078,14878],"dest":[15315,15296],"actor":7,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[16079,14878]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_power_cogs','areas',{"at":42400,"views":[[42399,0,0,0],[42400,1,1,1],[43066,1,1,1],[43067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="rattletrap_power_cogs" && r.cast===13 && r.owner===13206102);
   const expected={"key":"rattletrap_power_cogs","actor":7,"cast":13,"owner":13206102,"from":42400,"point":[10113.906,20610.469],"radius":0,"unit":false,"unitKey":null,"shape":0,"remaining":700};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_power_cogs','moves',{"at":46267,"views":[[45599,0,0,0],[45600,1,1,1],[46266,1,1,1],[46267,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="rattletrap_power_cogs" && r.cast===13 && r.actor===3);
   const expected={"key":"rattletrap_power_cogs","cast":13,"origin":[10100,21268],"dest":[10061,21551],"actor":3,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[10101,21268]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_rocket_flare','areas',{"at":312100,"views":[[312099,0,0,0],[312100,1,0,1],[318099,1,0,1],[318100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="rattletrap_rocket_flare" && r.cast===868 && r.owner===0);
   const expected={"key":"rattletrap_rocket_flare","actor":7,"cast":868,"owner":0,"point":[22682.152,13280.293],"radius":600,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":6000,"from":312100};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:601}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_rocket_flare','flights',{"at":312066,"views":[[312032,0,0,0],[312033,1,0,1],[312066,1,0,1],[312099,1,0,1],[312100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="rattletrap_rocket_flare" && r.cast===868 && r.handle===2198);
   const expected={"key":"rattletrap_rocket_flare","actor":7,"target":-1,"attack":false,"head":[22678.86088304,13213.1868307],"tail":[22675.223,13139.026],"cast":868,"handle":2198,"from":312033,"targetHandle":0,"origin":[22675.223,13139.026]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:2199}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_hookshot','casts',{"at":660933,"views":[[660932,0,0,0],[660933,1,1,1],[661692,1,1,1],[661693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="rattletrap_hookshot" && r.cast===1868 && r.actor===7);
   const expected={"key":"rattletrap_hookshot","item":false,"actor":7,"point":[16078,14878],"aim":null,"origin":[16078,14878],"at":660933,"cast":1868,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16079,14878]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_hookshot','hits',{"at":661333,"views":[[661332,0,0,0],[661333,1,1,1],[661692,1,1,1],[661693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="rattletrap_hookshot" && r.at===661333 && r.actor===7 && r.target===2);
   const expected={"key":"rattletrap_hookshot","actor":7,"at":661333,"target":2,"point":[15264,15324],"phase":0,"amount":53,"handle":2016607};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15265,15324]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_power_cogs','casts',{"at":41300,"views":[[41299,0,0,0],[41300,1,1,1],[42059,1,1,1],[42060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="rattletrap_power_cogs" && r.cast===13 && r.actor===7);
   const expected={"key":"rattletrap_power_cogs","item":false,"actor":7,"point":[10254,20153],"aim":null,"origin":[10254,20153],"at":41300,"cast":13,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10255,20153]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_power_cogs','hits',{"at":1700,"views":[[1699,0,0,0],[1700,1,1,1],[2059,1,1,1],[2060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="rattletrap_power_cogs" && r.at===1700 && r.actor===7 && r.target===3);
   const expected={"key":"rattletrap_power_cogs","actor":7,"at":1700,"target":3,"point":[14300,17198],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14301,17198]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_rocket_flare','casts',{"at":312033,"views":[[312032,0,0,0],[312033,1,1,1],[312792,1,1,1],[312793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="rattletrap_rocket_flare" && r.cast===868 && r.actor===7);
   const expected={"key":"rattletrap_rocket_flare","item":false,"actor":7,"point":[22675,13139],"aim":null,"origin":[22675,13139],"at":312033,"cast":868,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22676,13139]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['rattletrap_rocket_flare','hits',{"at":312067,"views":[[312066,0,0,0],[312067,1,1,1],[312426,1,1,1],[312427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="rattletrap_rocket_flare" && r.at===312067 && r.actor===7 && r.target===0);
   const expected={"key":"rattletrap_rocket_flare","actor":7,"at":312067,"target":0,"point":[22666,13268],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22667,13268]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
