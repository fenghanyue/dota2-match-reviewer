// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['tiny_avalanche','areas',{"at":154933,"views":[[154932,0,0,0],[154933,1,1,0],[155207,1,1,0],[155208,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tiny_avalanche" && r.cast===117 && r.owner===0);
   const expected={"key":"tiny_avalanche","actor":4,"cast":117,"owner":0,"point":[16104.343,16184.602],"radius":340,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:341}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_avalanche','badges',{"at":837900,"views":[[837899,0,0,0],[837900,1,1,1],[839399,1,1,1],[839400,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_tiny_avalanche_stun");
   const status=statuses[5].find(s=>s.skill==="tiny_avalanche" && s.kind==="modifier_tiny_avalanche_stun" && s.from===837.9 && s.auraSerial===26059);
   assert.ok(status);
   const interval={"from":837.9,"end":839.4,"target":5,"expectedEnd":837.9499999999999,"kind":"modifier_tiny_avalanche_stun","skill":"tiny_avalanche","mask":15,"flags":8,"removed":839.4,"auraSerial":26059};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tiny_avalanche_stun","skill":"tiny_avalanche","rank":1,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_avalanche','flights',{"at":154833,"views":[[154732,0,0,0],[154733,1,0,0],[154833,1,0,0],[154932,1,0,0],[154933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tiny_avalanche" && r.cast===117 && r.handle===978);
   const expected={"key":"tiny_avalanche","actor":4,"target":-1,"attack":false,"head":[15961.97875,16076.39886],"tail":[15842.557,15985.633],"cast":117,"handle":978,"from":154733,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:979}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_toss_tree','flights',{"at":21550,"views":[[21466,0,0,0],[21467,1,0,0],[21550,1,0,0],[21632,1,0,0],[21633,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tiny_toss_tree" && r.cast===10 && r.handle===1073741851);
   const expected={"key":"tiny_toss_tree","actor":4,"target":-1,"attack":false,"head":[17682,13203],"tail":[17617,13239],"cast":10,"handle":1073741851,"from":21467,"targetHandle":6358745};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741852}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_tree_channel','flights',{"at":76333,"views":[[75999,0,0,0],[76000,1,0,0],[76333,1,0,0],[76666,1,0,0],[76667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tiny_tree_channel" && r.cast===-1 && r.handle===371);
   const expected={"key":"tiny_tree_channel","actor":4,"target":-1,"attack":false,"head":[15332.5513794,15146.0925323],"tail":[15202.7925474,14973.4117883],"cast":-1,"handle":371,"from":76000,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:372}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_tree_grab','badges',{"at":66900,"views":[[66899,0,0,0],[66900,1,1,1],[75999,1,1,1],[76000,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_tiny_tree_grab");
   const status=statuses[4].find(s=>s.skill==="tiny_tree_grab" && s.kind==="modifier_tiny_tree_grab" && s.from===66.9);
   assert.ok(status);
   const interval={"from":66.9,"end":76,"target":4,"expectedEnd":null,"kind":"modifier_tiny_tree_grab","skill":"tiny_tree_grab","mask":15,"flags":0,"removed":76};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tiny_tree_grab","skill":"tiny_tree_grab","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_avalanche','casts',{"at":154733,"views":[[154732,0,0,0],[154733,1,1,0],[155492,1,1,0],[155493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tiny_avalanche" && r.cast===117 && r.actor===4);
   const expected={"key":"tiny_avalanche","item":false,"actor":4,"point":[15843,15986],"aim":null,"origin":[15843,15986],"at":154733,"cast":117,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15844,15986]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_avalanche','hits',{"at":154933,"views":[[154932,0,0,0],[154933,1,1,0],[155292,1,1,0],[155293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tiny_avalanche" && r.at===154933 && r.actor===4 && r.target===9);
   const expected={"key":"tiny_avalanche","actor":4,"at":154933,"target":9,"point":[16197,16509],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16198,16509]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_toss_tree','casts',{"at":21467,"views":[[21466,0,0,0],[21467,1,1,1],[22226,1,1,1],[22227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tiny_toss_tree" && r.cast===10 && r.actor===4);
   const expected={"key":"tiny_toss_tree","item":false,"actor":4,"point":[17617,13239],"aim":[17729,13160],"origin":[17617,13239],"at":21467,"cast":10,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17618,13239]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tiny_toss_tree','hits',{"at":21600,"views":[[21599,0,0,0],[21600,1,1,1],[21959,1,1,1],[21960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tiny_toss_tree" && r.at===21600 && r.actor===4 && r.target===8);
   const expected={"key":"tiny_toss_tree","actor":4,"at":21600,"target":8,"point":[17830,12917],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17831,12917]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165679765':[
  ['tiny_grow','badges',{"at":1843400,"views":[[1843399,0,0,0],[1843400,1,1,1],[1845266,1,1,1],[1845267,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tiny_toss_land_debuff");
   const status=statuses[0].find(s=>s.skill==="tiny_grow" && s.kind==="modifier_tiny_toss_land_debuff" && s.from===1843.4);
   assert.ok(status);
   const interval={"from":1843.4,"end":1845.267,"target":0,"expectedEnd":1846.4,"kind":"modifier_tiny_toss_land_debuff","skill":"tiny_grow","mask":15,"flags":0,"removed":1845.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tiny_toss_land_debuff","skill":"tiny_grow","rank":5,"benefit":null};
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
