// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189874':[
  ['viper_corrosive_skin','badges',{"at":1110600,"views":[[1110599,0,0,0],[1110600,1,1,1],[1114599,1,1,1],[1114600,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_viper_corrosive_skin_slow");
   const status=statuses[5].find(s=>s.skill==="viper_corrosive_skin" && s.kind==="modifier_viper_corrosive_skin_slow" && s.from===1110.6);
   assert.ok(status);
   const interval={"from":1110.6,"end":1114.6,"target":5,"expectedEnd":1114.6,"kind":"modifier_viper_corrosive_skin_slow","skill":"viper_corrosive_skin","mask":15,"flags":0,"removed":1118.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_viper_corrosive_skin_slow","skill":"viper_corrosive_skin","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_nethertoxin','areas',{"at":60000,"views":[[59999,0,0,0],[60000,1,1,1],[66532,1,1,1],[66533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="viper_nethertoxin" && r.cast===22 && r.owner===4540200);
   const expected={"key":"viper_nethertoxin","actor":1,"cast":22,"owner":4540200,"point":[16522.219,16466.906],"radius":400,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":6500,"from":60000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_nethertoxin','badges',{"at":2570500,"views":[[2570499,0,0,0],[2570500,1,1,1],[2574066,1,1,1],[2574067,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_viper_nethertoxin");
   const status=statuses[1].find(s=>s.skill==="viper_nethertoxin" && s.kind==="modifier_viper_nethertoxin" && s.from===2570.5 && s.auraSerial===88742);
   assert.ok(status);
   const interval={"from":2570.5,"end":2574.067,"target":1,"expectedEnd":2571,"kind":"modifier_viper_nethertoxin","skill":"viper_nethertoxin","mask":15,"flags":8,"removed":2574.067,"auraSerial":88742};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_viper_nethertoxin","skill":"viper_nethertoxin","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_nethertoxin','flights',{"at":59833,"views":[[59666,0,0,0],[59667,1,0,0],[59833,1,0,0],[59999,1,0,0],[60000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="viper_nethertoxin" && r.cast===22 && r.handle===213);
   const expected={"key":"viper_nethertoxin","actor":1,"target":-1,"attack":false,"head":[16066.692395600001,16267.215492399999],"tail":[15701.815,16107.256],"cast":22,"handle":213,"from":59667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:214}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_poison_attack','badges',{"at":729400,"views":[[729399,0,0,0],[729400,1,1,1],[733399,1,1,1],[733400,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_viper_poison_attack_slow");
   const status=statuses[5].find(s=>s.skill==="viper_poison_attack" && s.kind==="modifier_viper_poison_attack_slow" && s.from===729.4);
   assert.ok(status);
   const interval={"from":729.4,"end":733.4,"target":5,"expectedEnd":733.4,"kind":"modifier_viper_poison_attack_slow","skill":"viper_poison_attack","mask":15,"flags":0,"removed":733.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_viper_poison_attack_slow","skill":"viper_poison_attack","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_viper_strike','badges',{"at":728533,"views":[[728532,0,0,0],[728533,1,1,1],[733799,1,1,1],[733800,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_viper_viper_strike_slow");
   const status=statuses[5].find(s=>s.skill==="viper_viper_strike" && s.kind==="modifier_viper_viper_strike_slow" && s.from===728.533);
   assert.ok(status);
   const interval={"from":728.533,"end":733.8,"target":5,"expectedEnd":734.533,"kind":"modifier_viper_viper_strike_slow","skill":"viper_viper_strike","mask":15,"flags":0,"removed":733.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_viper_viper_strike_slow","skill":"viper_viper_strike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_viper_strike','flights',{"at":466683,"views":[[466399,0,0,0],[466400,1,0,0],[466683,1,0,0],[466966,1,0,0],[466967,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="viper_viper_strike" && r.cast===276 && r.handle===1073744976);
   const expected={"key":"viper_viper_strike","actor":1,"target":7,"attack":false,"head":[21055.015037593985,11648.496240601504],"tail":[20806.496240601504,11753.142857142857],"cast":276,"handle":1073744976,"from":466400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073744977}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_nethertoxin','casts',{"at":59633,"views":[[59632,0,0,0],[59633,1,1,1],[60392,1,1,1],[60393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="viper_nethertoxin" && r.cast===22 && r.actor===1);
   const expected={"key":"viper_nethertoxin","item":false,"actor":1,"point":[15702,16107],"aim":null,"origin":[15702,16107],"at":59633,"cast":22,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15703,16107]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_nethertoxin','hits',{"at":60500,"views":[[60499,0,0,0],[60500,1,1,1],[60859,1,1,1],[60860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="viper_nethertoxin" && r.at===60500 && r.actor===1 && r.target===7);
   const expected={"key":"viper_nethertoxin","actor":1,"at":60500,"target":7,"point":[16771,16703],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16772,16703]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_viper_strike','casts',{"at":466400,"views":[[466399,0,0,0],[466400,1,1,1],[467159,1,1,1],[467160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="viper_viper_strike" && r.cast===276 && r.actor===1);
   const expected={"key":"viper_viper_strike","item":false,"actor":1,"point":[20664,11812],"aim":[21382,11518],"origin":[20664,11812],"at":466400,"cast":276,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20665,11812]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['viper_viper_strike','hits',{"at":466867,"views":[[466866,0,0,0],[466867,1,1,1],[467226,1,1,1],[467227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="viper_viper_strike" && r.at===466867 && r.actor===1 && r.target===7);
   const expected={"key":"viper_viper_strike","actor":1,"at":466867,"target":7,"point":[21424,11484],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21425,11484]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
