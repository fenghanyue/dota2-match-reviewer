// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522945':[
  ['earth_spirit_boulder_smash','moves',{"at":1286967,"views":[[1286166,0,0,0],[1286167,1,1,1],[1286966,0,0,0],[1286967,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="earth_spirit_boulder_smash" && r.cast===1486 && r.actor===1);
   const expected={"key":"earth_spirit_boulder_smash","cast":1486,"origin":[15135,15496],"dest":[15171,16185],"actor":1,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15136,15496]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_geomagnetic_grip','moves',{"at":1281967,"views":[[1281366,0,0,0],[1281367,1,1,1],[1281966,1,1,1],[1281967,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="earth_spirit_geomagnetic_grip" && r.cast===1475 && r.actor===7);
   const expected={"key":"earth_spirit_geomagnetic_grip","cast":1475,"origin":[15295,15560],"dest":[15645,15538],"actor":7,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15296,15560]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_magnetize','areas',{"at":801200,"views":[[801199,0,0,0],[801200,1,1,1],[801474,1,1,1],[801475,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="earth_spirit_magnetize" && r.cast===834 && r.owner===12321053);
   const expected={"key":"earth_spirit_magnetize","actor":6,"cast":834,"owner":12321053,"point":[21811.121,11736.842],"radius":350,"impact":true,"phase":0,"from":801200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_petrify','areas',{"at":2305367,"views":[[2305366,0,0,0],[2305367,1,0,1],[2305641,1,0,1],[2305642,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="earth_spirit_petrify" && r.cast===2976 && r.owner===12321053);
   const expected={"key":"earth_spirit_petrify","actor":6,"cast":2976,"owner":12321053,"point":[23082.908,15935.48],"radius":450,"impact":true,"phase":0,"from":2305367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:451}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_stone_caller','areas',{"at":39933,"views":[[39932,0,0,0],[39933,1,1,1],[39999,1,1,1],[40000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="earth_spirit_stone_caller" && r.cast===13 && r.owner===10176248);
   const expected={"key":"earth_spirit_stone_caller","actor":6,"cast":13,"owner":10176248,"point":[22359.25,11558.1875],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_earth_spirit_stone","axis":null,"phase":0,"normal":60000,"from":39933};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_boulder_smash','casts',{"at":85600,"views":[[85599,0,0,0],[85600,1,1,1],[86359,1,1,1],[86360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="earth_spirit_boulder_smash" && r.cast===47 && r.actor===6);
   const expected={"key":"earth_spirit_boulder_smash","item":false,"actor":6,"point":[21085,9557],"aim":null,"origin":[21085,9557],"at":85600,"cast":47,"toggle":0,"trigger":false,"switchWard":false,"castType":6};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21086,9557]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_boulder_smash','hits',{"at":85600,"views":[[85599,0,0,0],[85600,1,1,1],[85959,1,1,1],[85960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earth_spirit_boulder_smash" && r.at===85600 && r.actor===6 && r.target===3);
   const expected={"key":"earth_spirit_boulder_smash","actor":6,"at":85600,"target":3,"point":[21064,9625],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21065,9625]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_geomagnetic_grip','casts',{"at":614933,"views":[[614932,0,0,0],[614933,1,0,1],[615692,1,0,1],[615693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="earth_spirit_geomagnetic_grip" && r.cast===590 && r.actor===6);
   const expected={"key":"earth_spirit_geomagnetic_grip","item":false,"actor":6,"point":[21671,10980],"aim":null,"origin":[21671,10980],"at":614933,"cast":590,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21672,10980]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_geomagnetic_grip','hits',{"at":614933,"views":[[614932,0,0,0],[614933,1,0,1],[615292,1,0,1],[615293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earth_spirit_geomagnetic_grip" && r.at===614933 && r.actor===6 && r.target===4);
   const expected={"key":"earth_spirit_geomagnetic_grip","actor":6,"at":614933,"target":4,"point":[21825,10635],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21826,10635]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_magnetize','casts',{"at":801200,"views":[[801199,0,0,0],[801200,1,1,1],[801959,1,1,1],[801960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="earth_spirit_magnetize" && r.cast===834 && r.actor===6);
   const expected={"key":"earth_spirit_magnetize","item":false,"actor":6,"point":[21802.812030075187,11728.315789473685],"aim":null,"origin":[21811,11737],"at":801200,"cast":834,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21812,11737]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_petrify','casts',{"at":2302967,"views":[[2302966,0,0,0],[2302967,1,1,1],[2303726,1,1,1],[2303727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="earth_spirit_petrify" && r.cast===2976 && r.actor===6);
   const expected={"key":"earth_spirit_petrify","item":false,"actor":6,"point":[22309,14146],"aim":null,"origin":[22309,14146],"at":2302967,"cast":2976,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22310,14146]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_petrify','hits',{"at":3120467,"views":[[3120466,0,0,0],[3120467,1,1,1],[3120826,1,1,1],[3120827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earth_spirit_petrify" && r.at===3120467 && r.actor===6 && r.target===3);
   const expected={"key":"earth_spirit_petrify","actor":6,"at":3120467,"target":3,"point":[13637,13005],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13638,13005]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_rolling_boulder','casts',{"at":19433,"views":[[19432,0,0,0],[19433,1,0,1],[20192,1,0,1],[20193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="earth_spirit_rolling_boulder" && r.cast===1 && r.actor===6);
   const expected={"key":"earth_spirit_rolling_boulder","item":false,"actor":6,"point":[21510,13915],"aim":null,"origin":[21510,13915],"at":19433,"cast":1,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21511,13915]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earth_spirit_rolling_boulder','hits',{"at":20833,"views":[[20832,0,0,0],[20833,1,1,1],[21192,1,1,1],[21193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earth_spirit_rolling_boulder" && r.at===20833 && r.actor===6 && r.target===3);
   const expected={"key":"earth_spirit_rolling_boulder","actor":6,"at":20833,"target":3,"point":[22581,13088],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22582,13088]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
