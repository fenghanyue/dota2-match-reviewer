// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167179997':[
  ['pugna_decrepify','badges',{"at":1096333,"views":[[1096332,0,0,0],[1096333,1,1,1],[1099832,1,1,1],[1099833,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pugna_decrepify");
   const status=statuses[0].find(s=>s.skill==="pugna_decrepify" && s.kind==="modifier_pugna_decrepify" && s.from===1096.333);
   assert.ok(status);
   const interval={"from":1096.333,"end":1099.833,"target":0,"expectedEnd":1099.833,"kind":"modifier_pugna_decrepify","skill":"pugna_decrepify","mask":15,"flags":0,"removed":1099.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pugna_decrepify","skill":"pugna_decrepify","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_decrepify','casts',{"at":326233,"views":[[326232,0,0,0],[326233,1,1,1],[326992,1,1,1],[326993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pugna_decrepify" && r.cast===343 && r.actor===6);
   const expected={"key":"pugna_decrepify","item":false,"actor":6,"point":[16284,16328],"aim":[16236,16132],"origin":[16284,16328],"at":326233,"cast":343,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16285,16328]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_life_drain','badges',{"at":1096733,"views":[[1096732,0,0,0],[1096733,1,1,1],[1098732,1,1,1],[1098733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pugna_life_drain");
   const status=statuses[0].find(s=>s.skill==="pugna_life_drain" && s.kind==="modifier_pugna_life_drain" && s.from===1096.733);
   assert.ok(status);
   const interval={"from":1096.733,"end":1098.733,"target":0,"expectedEnd":null,"kind":"modifier_pugna_life_drain","skill":"pugna_life_drain","mask":15,"flags":0,"removed":1098.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pugna_life_drain","skill":"pugna_life_drain","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_life_drain','casts',{"at":450867,"views":[[450866,0,0,0],[450867,1,1,1],[451626,1,1,1],[451627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pugna_life_drain" && r.cast===500 && r.actor===6);
   const expected={"key":"pugna_life_drain","item":false,"actor":6,"point":[11075,20109],"aim":[10742,20773],"origin":[11075,20109],"at":450867,"cast":500,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11076,20109]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_life_drain','channels',{"at":452267,"views":[[450866,0,0,0],[450867,1,1,1],[452267,1,1,1],[453666,1,1,1],[453667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="pugna_life_drain" && r.cast===500);
   const expected={"key":"pugna_life_drain","actor":6,"cast":500,"dest":null,"elapsed":1400,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_life_drain','hits',{"at":451133,"views":[[451132,0,0,0],[451133,1,1,1],[451492,1,1,1],[451493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pugna_life_drain" && r.at===451133 && r.actor===6 && r.target===1);
   const expected={"key":"pugna_life_drain","actor":6,"at":451133,"target":1,"point":[10654,20773],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10655,20773]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_nether_blast','areas',{"at":41267,"views":[[41266,0,0,0],[41267,1,0,1],[42066,1,0,1],[42067,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="pugna_nether_blast" && r.cast===28 && r.owner===15632135);
   const expected={"key":"pugna_nether_blast","actor":6,"cast":28,"owner":15632135,"point":[17196.223,16828.53],"radius":0,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0.034,"normal":-1000,"from":41233};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_nether_blast','casts',{"at":41233,"views":[[41232,0,0,0],[41233,1,1,1],[41992,1,1,1],[41993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pugna_nether_blast" && r.cast===28 && r.actor===6);
   const expected={"key":"pugna_nether_blast","item":false,"actor":6,"point":[17531,17236],"aim":null,"origin":[17531,17236],"at":41233,"cast":28,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17532,17236]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_nether_blast','hits',{"at":42067,"views":[[42066,0,0,0],[42067,1,1,1],[42426,1,1,1],[42427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pugna_nether_blast" && r.at===42067 && r.actor===6 && r.target===1);
   const expected={"key":"pugna_nether_blast","actor":6,"at":42067,"target":1,"point":[17077,16666],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17078,16666]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_nether_ward','areas',{"at":52467,"views":[[52466,0,0,0],[52467,1,1,1],[72732,1,1,1],[72733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="pugna_nether_ward" && r.cast===41 && r.owner===13535014);
   const expected={"key":"pugna_nether_ward","actor":6,"cast":41,"owner":13535014,"point":[16814.219,16676.125],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_pugna_nether_ward","axis":null,"phase":0,"normal":21000,"from":52467};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_nether_ward','badges',{"at":609633,"views":[[609632,0,0,0],[609633,1,1,1],[620332,1,0,1],[620333,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pugna_nether_ward_aura");
   const status=statuses[0].find(s=>s.skill==="pugna_nether_ward" && s.kind==="modifier_pugna_nether_ward_aura" && s.from===609.633 && s.auraSerial===18529);
   assert.ok(status);
   const interval={"from":609.633,"end":620.333,"target":0,"expectedEnd":610.133,"kind":"modifier_pugna_nether_ward_aura","skill":"pugna_nether_ward","mask":15,"flags":8,"removed":620.333,"auraSerial":18529};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pugna_nether_ward_aura","skill":"pugna_nether_ward","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_nether_ward','casts',{"at":52467,"views":[[52466,0,0,0],[52467,1,1,1],[53226,1,1,1],[53227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pugna_nether_ward" && r.cast===41 && r.actor===6);
   const expected={"key":"pugna_nether_ward","item":false,"actor":6,"point":[16764,16812],"aim":null,"origin":[16764,16812],"at":52467,"cast":41,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16765,16812]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_nether_ward','hits',{"at":65667,"views":[[65666,0,0,0],[65667,1,1,1],[66026,1,1,1],[66027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pugna_nether_ward" && r.at===65667 && r.actor===6 && r.target===1);
   const expected={"key":"pugna_nether_ward","actor":6,"at":65667,"target":1,"point":[15941,16278],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15942,16278]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pugna_oblivion_savant','innates',{"at":804533,"views":[[804532,1,0,1],[804533,1,0,1],[848266,1,0,1],[848267,1,0,1]],"slot":6},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(6,ms/1000,side).filter(r=>r.key==="pugna_oblivion_savant");
   const expected={"key":"pugna_oblivion_savant"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":354,"at":804.533,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
