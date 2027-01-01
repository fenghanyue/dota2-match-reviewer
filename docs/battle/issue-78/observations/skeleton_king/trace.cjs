// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166909968':[
  ['skeleton_king_bone_guard','badges',{"at":2130867,"views":[[2130866,0,0,0],[2130867,1,1,1],[2131466,1,1,1],[2131467,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_skeleton_king_reincarnation_spawn_skeletons");
   const status=statuses[5].find(s=>s.skill==="skeleton_king_bone_guard" && s.kind==="modifier_skeleton_king_reincarnation_spawn_skeletons" && s.from===2130.867);
   assert.ok(status);
   const interval={"from":2130.867,"end":2131.467,"target":5,"expectedEnd":null,"kind":"modifier_skeleton_king_reincarnation_spawn_skeletons","skill":"skeleton_king_bone_guard","mask":15,"flags":0,"removed":2131.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skeleton_king_reincarnation_spawn_skeletons","skill":"skeleton_king_bone_guard","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_bone_guard','casts',{"at":128233,"views":[[128232,0,0,0],[128233,1,1,1],[128992,1,1,1],[128993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="skeleton_king_bone_guard" && r.cast===43 && r.actor===2);
   const expected={"key":"skeleton_king_bone_guard","item":false,"actor":2,"point":[9935,19837],"aim":null,"origin":[9935,19837],"at":128233,"cast":43,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9936,19837]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_bone_guard','hits',{"at":130467,"views":[[130466,0,0,0],[130467,1,0,0],[130826,1,0,0],[130827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skeleton_king_bone_guard" && r.at===130467 && r.actor===-1 && r.target===9);
   const expected={"key":"skeleton_king_bone_guard","actor":-1,"at":130467,"target":9,"point":[9833,19328],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9834,19328]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_hellfire_blast','badges',{"at":465367,"views":[[465366,0,0,0],[465367,1,1,1],[466566,1,1,1],[466567,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[2].find(s=>s.skill==="skeleton_king_hellfire_blast" && s.kind==="modifier_stunned" && s.from===465.367);
   assert.ok(status);
   const interval={"from":465.367,"end":466.567,"target":2,"expectedEnd":466.567,"kind":"modifier_stunned","skill":"skeleton_king_hellfire_blast","mask":15,"flags":0,"removed":466.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"skeleton_king_hellfire_blast","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_hellfire_blast','casts',{"at":129033,"views":[[129032,0,0,0],[129033,1,1,1],[129792,1,1,1],[129793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="skeleton_king_hellfire_blast" && r.cast===44 && r.actor===2);
   const expected={"key":"skeleton_king_hellfire_blast","item":false,"actor":2,"point":[9902,19751],"aim":[9812,19353],"origin":[9902,19751],"at":129033,"cast":44,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9903,19751]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_hellfire_blast','flights',{"at":129183,"views":[[128999,0,0,0],[129000,1,0,0],[129183,1,0,0],[129366,1,0,0],[129367,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="skeleton_king_hellfire_blast" && r.cast===44 && r.handle===1073742556);
   const expected={"key":"skeleton_king_hellfire_blast","actor":2,"target":9,"attack":false,"head":[9855.059701492537,19536.79104477612],"tail":[9901.21052631579,19747.48120300752],"cast":44,"handle":1073742556,"from":129000,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742557}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_hellfire_blast','hits',{"at":129267,"views":[[129266,0,0,0],[129267,1,1,1],[129626,1,1,1],[129627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skeleton_king_hellfire_blast" && r.at===129267 && r.actor===2 && r.target===9);
   const expected={"key":"skeleton_king_hellfire_blast","actor":2,"at":129267,"target":9,"point":[9825,19324],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9826,19324]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_mortal_strike','badges',{"at":2778900,"views":[[2778899,0,0,0],[2778900,1,1,1],[2779532,1,1,1],[2779533,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_skeleton_king_curse");
   const status=statuses[7].find(s=>s.skill==="skeleton_king_mortal_strike" && s.kind==="modifier_skeleton_king_curse" && s.from===2778.9);
   assert.ok(status);
   const interval={"from":2778.9,"end":2779.533,"target":7,"expectedEnd":2781.9,"kind":"modifier_skeleton_king_curse","skill":"skeleton_king_mortal_strike","mask":15,"flags":0,"removed":2779.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skeleton_king_curse","skill":"skeleton_king_mortal_strike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_mortal_strike','hits',{"at":2789134,"views":[[2789133,0,0,0],[2789134,1,1,1],[2789493,1,1,1],[2789494,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skeleton_king_mortal_strike" && r.at===2789134 && r.actor===2 && r.target===7);
   const expected={"key":"skeleton_king_mortal_strike","actor":2,"at":2789134,"target":7,"point":[16379,16398],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16380,16398]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_reincarnation','badges',{"at":2130867,"views":[[2130866,0,0,0],[2130867,1,1,1],[2134866,1,1,1],[2134867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_skeleton_king_reincarnate_slow");
   const status=statuses[5].find(s=>s.skill==="skeleton_king_reincarnation" && s.kind==="modifier_skeleton_king_reincarnate_slow" && s.from===2130.867);
   assert.ok(status);
   const interval={"from":2130.867,"end":2134.867,"target":5,"expectedEnd":2134.867,"kind":"modifier_skeleton_king_reincarnate_slow","skill":"skeleton_king_reincarnation","mask":15,"flags":0,"removed":2134.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skeleton_king_reincarnate_slow","skill":"skeleton_king_reincarnation","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_reincarnation','casts',{"at":600833,"views":[[600832,0,0,0],[600833,1,0,0],[601592,1,0,0],[601593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="skeleton_king_reincarnation" && r.cast===462 && r.actor===2);
   const expected={"key":"skeleton_king_reincarnation","item":false,"actor":2,"point":[10975,21558],"aim":null,"origin":[10975,21558],"at":600833,"cast":462,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10976,21558]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_reincarnation','hits',{"at":600833,"views":[[600832,0,0,0],[600833,1,1,0],[601192,1,1,0],[601193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skeleton_king_reincarnation" && r.at===600833 && r.actor===2 && r.target===2);
   const expected={"key":"skeleton_king_reincarnation","actor":2,"at":600833,"target":2,"point":[10975,21558],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10976,21558]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_vampiric_spirit','badges',{"at":2250900,"views":[[2250899,0,0,0],[2250900,1,1,0],[2253199,1,1,0],[2253200,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_skeleton_king_reincarnation_scepter");
   const status=statuses[0].find(s=>s.skill==="skeleton_king_vampiric_spirit" && s.kind==="modifier_skeleton_king_reincarnation_scepter" && s.from===2250.9 && s.auraSerial===90141);
   assert.ok(status);
   const interval={"from":2250.9,"end":2253.2,"target":0,"expectedEnd":2251.4,"kind":"modifier_skeleton_king_reincarnation_scepter","skill":"skeleton_king_vampiric_spirit","mask":5,"flags":8,"removed":2253.2,"auraSerial":90141};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skeleton_king_reincarnation_scepter","skill":"skeleton_king_vampiric_spirit","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skeleton_king_vampiric_spirit','hits',{"at":994300,"views":[[994299,0,0,0],[994300,1,0,0],[994659,1,0,0],[994660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skeleton_king_vampiric_spirit" && r.at===994300 && r.actor===8 && r.target===2);
   const expected={"key":"skeleton_king_vampiric_spirit","actor":8,"at":994300,"target":2,"point":[11362,20387],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11363,20387]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
