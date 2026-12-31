// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['morphling_adaptive_strike_agi','casts',{"at":548800,"views":[[548799,0,0,0],[548800,1,1,1],[549559,1,1,1],[549560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.cast===410 && r.actor===9);
   const expected={"key":"morphling_adaptive_strike_agi","item":false,"actor":9,"point":[10597,20288],"aim":[10222,19995],"origin":[10597,20288],"at":548800,"cast":410,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10598,20288]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_adaptive_strike_agi','hits',{"at":549233,"views":[[549232,0,0,0],[549233,1,1,1],[549592,1,1,1],[549593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.at===549233 && r.actor===9 && r.target===4);
   const expected={"key":"morphling_adaptive_strike_agi","actor":9,"at":549233,"target":4,"point":[10167,19960],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10168,19960]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_agi','casts',{"at":23133,"views":[[23132,0,0,0],[23133,1,0,1],[23892,1,0,1],[23893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_morph_agi" && r.cast===3 && r.actor===9);
   const expected={"key":"morphling_morph_agi","item":false,"actor":9,"point":[18117,22023],"aim":null,"origin":[18117,22023],"at":23133,"cast":3,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18118,22023]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_replicate','casts',{"at":1029267,"views":[[1029266,0,0,0],[1029267,1,1,1],[1030026,1,1,1],[1030027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_morph_replicate" && r.cast===884 && r.actor===9);
   const expected={"key":"morphling_morph_replicate","item":false,"actor":9,"point":[9806.90977443609,19616.61654135338],"aim":null,"origin":[9807,19617],"at":1029267,"cast":884,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9808,19617]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_str','casts',{"at":33200,"views":[[33199,0,0,0],[33200,1,1,1],[33959,1,1,1],[33960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_morph_str" && r.cast===11 && r.actor===9);
   const expected={"key":"morphling_morph_str","item":false,"actor":9,"point":[11047,20837],"aim":null,"origin":[11047,20837],"at":33200,"cast":11,"toggle":8,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11048,20837]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_replicate','casts',{"at":1026867,"views":[[1026866,0,0,0],[1026867,1,1,1],[1027626,1,1,1],[1027627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_replicate" && r.cast===879 && r.actor===9);
   const expected={"key":"morphling_replicate","item":false,"actor":9,"point":[9946,19409],"aim":[10260,19504],"origin":[9946,19409],"at":1026867,"cast":879,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9947,19409]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','casts',{"at":134600,"views":[[134599,0,0,0],[134600,1,1,1],[135359,1,1,1],[135360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="morphling_waveform" && r.cast===73 && r.actor===9);
   const expected={"key":"morphling_waveform","item":false,"actor":9,"point":[11151,20614],"aim":null,"origin":[11151,20614],"at":134600,"cast":73,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11152,20614]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','hits',{"at":134600,"views":[[134599,0,0,0],[134600,1,1,1],[134959,1,1,1],[134960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="morphling_waveform" && r.at===134600 && r.actor===9 && r.target===3);
   const expected={"key":"morphling_waveform","actor":9,"at":134600,"target":3,"point":[11029,20513],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11030,20513]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['morphling_adaptive_strike_agi','badges',{"at":2940567,"views":[[2940566,0,0,0],[2940567,1,1,1],[2942299,1,0,1],[2942300,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[3].find(s=>s.skill==="morphling_adaptive_strike_agi" && s.kind==="modifier_stunned" && s.from===2940.567);
   assert.ok(status);
   const interval={"from":2940.567,"end":2942.3,"target":3,"expectedEnd":2942.2989572,"kind":"modifier_stunned","skill":"morphling_adaptive_strike_agi","mask":15,"flags":0,"removed":2942.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"morphling_adaptive_strike_agi","rank":1,"benefit":false,"detail":"morph-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_adaptive_strike_agi','flights',{"at":649233,"views":[[648932,0,0,0],[648933,1,0,0],[649233,1,0,0],[649532,1,0,0],[649533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.cast===559 && r.handle===1073747011);
   const expected={"key":"morphling_adaptive_strike_agi","actor":3,"target":8,"attack":false,"head":[22713.676691729324,12928.977443609023],"tail":[22596.13432835821,13099.194029850747],"cast":559,"handle":1073747011,"from":648933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073747012}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_adaptive_strike_agi','moves',{"at":649600,"views":[[649132,0,0,0],[649133,1,1,1],[649599,1,1,1],[649600,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="morphling_adaptive_strike_agi" && r.cast===559 && r.actor===8);
   const expected={"key":"morphling_adaptive_strike_agi","cast":559,"origin":[22728,12911],"dest":[22898,12653],"actor":8,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[22729,12911]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_agi','badges',{"at":195533,"views":[[195532,0,0,0],[195533,1,1,1],[196332,1,1,1],[196333,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_morphling_morph_agi");
   const status=statuses[3].find(s=>s.skill==="morphling_morph_agi" && s.kind==="modifier_morphling_morph_agi" && s.from===195.533);
   assert.ok(status);
   const interval={"from":195.533,"end":196.333,"target":3,"expectedEnd":null,"kind":"modifier_morphling_morph_agi","skill":"morphling_morph_agi","mask":15,"flags":0,"removed":196.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_morphling_morph_agi","skill":"morphling_morph_agi","rank":4,"benefit":null,"detail":"morph-agi"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_morph_str','badges',{"at":223933,"views":[[223932,0,0,0],[223933,1,1,1],[224532,1,1,1],[224533,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_morphling_morph_str");
   const status=statuses[3].find(s=>s.skill==="morphling_morph_str" && s.kind==="modifier_morphling_morph_str" && s.from===223.933);
   assert.ok(status);
   const interval={"from":223.933,"end":224.533,"target":3,"expectedEnd":null,"kind":"modifier_morphling_morph_str","skill":"morphling_morph_str","mask":15,"flags":0,"removed":224.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_morphling_morph_str","skill":"morphling_morph_str","rank":4,"benefit":null,"detail":"morph-str"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_replicate','badges',{"at":1274133,"views":[[1274132,0,0,0],[1274133,1,1,0],[1310132,1,1,0],[1310133,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_morphling_replicate_manager");
   const status=statuses[3].find(s=>s.skill==="morphling_replicate" && s.kind==="modifier_morphling_replicate_manager" && s.from===1274.133);
   assert.ok(status);
   const interval={"from":1274.133,"end":1310.133,"target":3,"expectedEnd":1310.133,"kind":"modifier_morphling_replicate_manager","skill":"morphling_replicate","mask":0,"flags":0,"removed":1310.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_morphling_replicate_manager","skill":"morphling_replicate","rank":4,"benefit":true,"detail":"morph-copy"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','flights',{"at":439733,"views":[[439399,0,0,0],[439400,1,0,0],[439733,1,0,0],[440066,1,0,0],[440067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="morphling_waveform" && r.cast===341 && r.handle===3084);
   const expected={"key":"morphling_waveform","actor":3,"target":-1,"attack":false,"head":[21649.962794750998,12193.734370099999],"tail":[21635.715735471,11894.0728421],"cast":341,"handle":3084,"from":439400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:3085}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['morphling_waveform','moves',{"at":440133,"views":[[439399,0,0,0],[439400,1,1,0],[440132,1,1,0],[440133,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="morphling_waveform" && r.cast===341 && r.actor===3);
   const expected={"key":"morphling_waveform","cast":341,"origin":[21630,11778],"dest":[21674,12595],"actor":3,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[21631,11778]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
