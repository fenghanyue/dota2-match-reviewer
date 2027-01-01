// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167599923':[
  ['puck_dream_coil','areas',{"at":514700,"views":[[514699,0,0,0],[514700,1,1,1],[519699,1,1,1],[519700,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="puck_dream_coil" && r.cast===475 && r.owner===13977716);
   const expected={"key":"puck_dream_coil","actor":4,"cast":475,"owner":13977716,"point":[16482.719,17309.75],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":5000,"from":514700};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_dream_coil','badges',{"at":1622500,"views":[[1622499,0,0,0],[1622500,1,1,1],[1622799,1,1,1],[1622800,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_puck_coiled");
   const status=statuses[5].find(s=>s.skill==="puck_dream_coil" && s.kind==="modifier_puck_coiled" && s.from===1622.5);
   assert.ok(status);
   const interval={"from":1622.5,"end":1622.8,"target":5,"expectedEnd":1628.6,"kind":"modifier_puck_coiled","skill":"puck_dream_coil","mask":15,"flags":0,"removed":1622.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_puck_coiled","skill":"puck_dream_coil","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_dream_coil','casts',{"at":514700,"views":[[514699,0,0,0],[514700,1,1,1],[515459,1,1,1],[515460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="puck_dream_coil" && r.cast===475 && r.actor===4);
   const expected={"key":"puck_dream_coil","item":false,"actor":4,"point":[17134,16999],"aim":null,"origin":[17134,16999],"at":514700,"cast":475,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17135,16999]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_dream_coil','hits',{"at":514700,"views":[[514699,0,0,0],[514700,1,1,1],[515059,1,1,1],[515060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="puck_dream_coil" && r.at===514700 && r.actor===4 && r.target===7);
   const expected={"key":"puck_dream_coil","actor":4,"at":514700,"target":7,"point":[16307,17519],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16308,17519]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_ethereal_jaunt','casts',{"at":70400,"views":[[70399,0,0,0],[70400,1,1,1],[71159,1,1,1],[71160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="puck_ethereal_jaunt" && r.cast===39 && r.actor===4);
   const expected={"key":"puck_ethereal_jaunt","item":false,"actor":4,"point":[15237,16067],"aim":null,"origin":[15237,16067],"at":70400,"cast":39,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15238,16067]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_illusory_orb','casts',{"at":25500,"views":[[25499,0,0,0],[25500,1,1,1],[26259,1,1,1],[26260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="puck_illusory_orb" && r.cast===10 && r.actor===4);
   const expected={"key":"puck_illusory_orb","item":false,"actor":4,"point":[15412,15812],"aim":null,"origin":[15412,15812],"at":25500,"cast":10,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15413,15812]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_illusory_orb','flights',{"at":28083,"views":[[25499,0,0,0],[25500,1,0,0],[28083,1,0,0],[30666,1,0,0],[30667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="puck_illusory_orb" && r.cast===10 && r.handle===51);
   const expected={"key":"puck_illusory_orb","actor":4,"target":-1,"attack":false,"head":[16037.466165413534,16129.03007518797],"tail":[16089.992481203008,16165.187969924813],"cast":10,"handle":51,"from":25500,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:52}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_illusory_orb','hits',{"at":67100,"views":[[67099,0,0,0],[67100,1,1,1],[67459,1,1,1],[67460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="puck_illusory_orb" && r.at===67100 && r.actor===4 && r.target===7);
   const expected={"key":"puck_illusory_orb","actor":4,"at":67100,"target":7,"point":[16838,16545],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16839,16545]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_phase_shift','badges',{"at":61033,"views":[[61032,0,0,0],[61033,1,1,1],[61066,1,1,1],[61067,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_puck_phase_shift");
   const status=statuses[4].find(s=>s.skill==="puck_phase_shift" && s.kind==="modifier_puck_phase_shift" && s.from===61.033);
   assert.ok(status);
   const interval={"from":61.033,"end":61.067,"target":4,"expectedEnd":62.033,"kind":"modifier_puck_phase_shift","skill":"puck_phase_shift","mask":15,"flags":0,"removed":61.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_puck_phase_shift","skill":"puck_phase_shift","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_phase_shift','casts',{"at":61033,"views":[[61032,0,0,0],[61033,1,1,1],[61792,1,1,1],[61793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="puck_phase_shift" && r.cast===33 && r.actor===4);
   const expected={"key":"puck_phase_shift","item":false,"actor":4,"point":[16655.323308270676,16585.255639097744],"aim":null,"origin":[16665,16586],"at":61033,"cast":33,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16666,16586]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_phase_shift','channels',{"at":61050,"views":[[61032,0,0,0],[61033,1,1,1],[61050,1,1,1],[61066,1,1,1],[61067,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="puck_phase_shift" && r.cast===33);
   const expected={"key":"puck_phase_shift","actor":4,"cast":33,"dest":null,"elapsed":17,"normal":1000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:18}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_phase_shift','hits',{"at":1676933,"views":[[1676932,0,0,0],[1676933,1,1,1],[1677292,1,1,1],[1677293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="puck_phase_shift" && r.at===1676933 && r.actor===4 && r.target===5);
   const expected={"key":"puck_phase_shift","actor":4,"at":1676933,"target":5,"point":[11589,18548],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11590,18548]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_waning_rift','areas',{"at":197500,"views":[[197499,0,0,0],[197500,1,1,0],[197774,1,1,0],[197775,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="puck_waning_rift" && r.cast===155 && r.owner===0);
   const expected={"key":"puck_waning_rift","actor":4,"cast":155,"owner":0,"point":[16367.906,16526.906],"radius":400,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_waning_rift','badges',{"at":1072333,"views":[[1072332,0,0,0],[1072333,1,1,1],[1075832,1,0,1],[1075833,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_silence");
   const status=statuses[5].find(s=>s.skill==="puck_waning_rift" && s.kind==="modifier_silence" && s.from===1072.333);
   assert.ok(status);
   const interval={"from":1072.333,"end":1075.833,"target":5,"expectedEnd":1075.833,"kind":"modifier_silence","skill":"puck_waning_rift","mask":15,"flags":4,"removed":1075.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_silence","skill":"puck_waning_rift","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_waning_rift','casts',{"at":197500,"views":[[197499,0,0,0],[197500,1,1,1],[198259,1,1,1],[198260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="puck_waning_rift" && r.cast===155 && r.actor===4);
   const expected={"key":"puck_waning_rift","item":false,"actor":4,"point":[16363,16526],"aim":null,"origin":[16368,16527],"at":197500,"cast":155,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16369,16527]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['puck_waning_rift','hits',{"at":349700,"views":[[349699,0,0,0],[349700,1,1,1],[350059,1,1,1],[350060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="puck_waning_rift" && r.at===349700 && r.actor===4 && r.target===6);
   const expected={"key":"puck_waning_rift","actor":4,"at":349700,"target":6,"point":[16040,16029],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16041,16029]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
