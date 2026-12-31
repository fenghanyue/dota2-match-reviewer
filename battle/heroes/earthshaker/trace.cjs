// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['earthshaker_aftershock','badges',{"at":142000,"views":[[141999,0,0,0],[142000,1,1,1],[142999,1,1,1],[143000,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="earthshaker_aftershock" && s.kind==="modifier_stunned" && s.from===142);
   assert.ok(status);
   const interval={"from":142,"end":143,"target":5,"expectedEnd":143,"kind":"modifier_stunned","skill":"earthshaker_aftershock","mask":15,"flags":1,"removed":143};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"earthshaker_aftershock","rank":1,"detail":"shaker-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_echo_slam','flights',{"at":1028516,"views":[[1028099,0,0,0],[1028100,1,0,0],[1028516,1,0,0],[1028932,1,0,0],[1028933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="earthshaker_echo_slam" && r.cast===-1 && r.handle===1073749410);
   const expected={"key":"earthshaker_echo_slam","actor":5,"target":6,"attack":false,"head":[14437.135338345865,21085.751879699248],"tail":[14548.201492537313,21123.246268656716],"cast":-1,"handle":1073749410,"from":1028100,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073749411}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_enchant_totem','badges',{"at":80867,"views":[[80866,0,0,0],[80867,1,1,1],[83266,1,1,1],[83267,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_earthshaker_enchant_totem");
   const status=statuses[3].find(s=>s.skill==="earthshaker_enchant_totem" && s.kind==="modifier_earthshaker_enchant_totem" && s.from===80.867);
   assert.ok(status);
   const interval={"from":80.867,"end":83.267,"target":3,"expectedEnd":94.867,"kind":"modifier_earthshaker_enchant_totem","skill":"earthshaker_enchant_totem","mask":15,"flags":0,"removed":83.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_earthshaker_enchant_totem","skill":"earthshaker_enchant_totem","rank":4,"benefit":true,"detail":"totem"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_fissure','badges',{"at":761333,"views":[[761332,0,0,0],[761333,1,1,1],[762332,1,1,1],[762333,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_earthshaker_fissure_stun");
   const status=statuses[5].find(s=>s.skill==="earthshaker_fissure" && s.kind==="modifier_earthshaker_fissure_stun" && s.from===761.333);
   assert.ok(status);
   const interval={"from":761.333,"end":762.333,"target":5,"expectedEnd":762.333,"kind":"modifier_earthshaker_fissure_stun","skill":"earthshaker_fissure","mask":15,"flags":1,"removed":762.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_earthshaker_fissure_stun","skill":"earthshaker_fissure","rank":1,"detail":"shaker-stun"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_slugger','flights',{"at":83633,"views":[[83266,0,0,0],[83267,1,0,0],[83633,1,0,0],[83999,1,0,0],[84000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="earthshaker_slugger" && r.cast===-1 && r.handle===348);
   const expected={"key":"earthshaker_slugger","actor":3,"target":-1,"attack":false,"head":[10525.451674799999,21951.9996908],"tail":[10240.505002799999,21694.5867788],"cast":-1,"handle":348,"from":83267,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:349}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_aftershock','hits',{"at":142000,"views":[[141999,0,0,0],[142000,1,1,1],[142359,1,1,1],[142360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earthshaker_aftershock" && r.at===142000 && r.actor===3 && r.target===5);
   const expected={"key":"earthshaker_aftershock","actor":3,"at":142000,"target":5,"point":[10611,22044],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10612,22044]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_echo_slam','hits',{"at":672467,"views":[[672466,0,0,0],[672467,1,1,1],[672826,1,1,1],[672827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earthshaker_echo_slam" && r.at===672467 && r.actor===3 && r.target===9);
   const expected={"key":"earthshaker_echo_slam","actor":3,"at":672467,"target":9,"point":[16328,16777],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16329,16777]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_enchant_totem','hits',{"at":142467,"views":[[142466,0,0,0],[142467,1,1,1],[142826,1,1,1],[142827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earthshaker_enchant_totem" && r.at===142467 && r.actor===3 && r.target===5);
   const expected={"key":"earthshaker_enchant_totem","actor":3,"at":142467,"target":5,"point":[10611,22044],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10612,22044]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_fissure','casts',{"at":281200,"views":[[281199,0,0,0],[281200,1,1,1],[281959,1,1,1],[281960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="earthshaker_fissure" && r.cast===777 && r.actor===3);
   const expected={"key":"earthshaker_fissure","item":false,"actor":3,"point":[11033,21301],"aim":null,"origin":[11033,21301],"at":281200,"cast":777,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11034,21301]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_fissure','hits',{"at":281200,"views":[[281199,0,0,0],[281200,1,1,1],[281559,1,1,1],[281560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earthshaker_fissure" && r.at===281200 && r.actor===3 && r.target===7);
   const expected={"key":"earthshaker_fissure","actor":3,"at":281200,"target":7,"point":[11159,21305],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11160,21305]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['earthshaker_slugger','hits',{"at":128333,"views":[[128332,0,0,0],[128333,1,1,1],[128692,1,1,1],[128693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="earthshaker_slugger" && r.at===128333 && r.actor===3 && r.target===7);
   const expected={"key":"earthshaker_slugger","actor":3,"at":128333,"target":7,"point":[12384,21910],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12385,21910]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399965':[
  ['earthshaker_echo_slam','casts',{"at":1684167,"views":[[1684166,0,0,0],[1684167,1,1,0],[1684926,1,1,0],[1684927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="earthshaker_echo_slam" && r.cast===1990 && r.actor===2);
   const expected={"key":"earthshaker_echo_slam","item":false,"actor":2,"point":[12366,9512],"aim":null,"origin":[12366,9512],"at":1684167,"cast":1990,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12367,9512]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522960':[
  ['earthshaker_enchant_totem','moves',{"at":1482433,"views":[[1482432,0,0,0],[1482433,1,0,1],[1483499,1,0,1],[1483500,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="earthshaker_enchant_totem" && r.cast===2184 && r.actor===7);
   const expected={"key":"earthshaker_enchant_totem","cast":2184,"actor":7,"origin":[22239,21127],"dest":[22256.36842105263,21150.075187969924]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[22240,21127]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
