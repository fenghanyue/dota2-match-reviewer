// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167179997':[
  ['chen_divine_favor','badges',{"at":371467,"views":[[371466,0,0,0],[371467,1,0,1],[389332,1,0,1],[389333,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_chen_divine_favor");
   const status=statuses[5].find(s=>s.skill==="chen_divine_favor" && s.kind==="modifier_chen_divine_favor" && s.from===371.467 && s.auraSerial===10928);
   assert.ok(status);
   const interval={"from":371.467,"end":389.333,"target":5,"expectedEnd":371.967,"kind":"modifier_chen_divine_favor","skill":"chen_divine_favor","mask":15,"flags":8,"removed":389.333,"auraSerial":10928};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_chen_divine_favor","skill":"chen_divine_favor","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_divine_favor','casts',{"at":267033,"views":[[267032,0,0,0],[267033,1,0,1],[267792,1,0,1],[267793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chen_divine_favor" && r.cast===299 && r.actor===7);
   const expected={"key":"chen_divine_favor","item":false,"actor":7,"point":[10809,21086],"aim":null,"origin":[10809,21086],"at":267033,"cast":299,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10810,21086]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_hand_of_god','badges',{"at":892900,"views":[[892899,0,0,0],[892900,1,1,1],[902899,1,1,1],[902900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_chen_hand_of_god_hot");
   const status=statuses[5].find(s=>s.skill==="chen_hand_of_god" && s.kind==="modifier_chen_hand_of_god_hot" && s.from===892.9);
   assert.ok(status);
   const interval={"from":892.9,"end":902.9,"target":5,"expectedEnd":902.9,"kind":"modifier_chen_hand_of_god_hot","skill":"chen_hand_of_god","mask":15,"flags":0,"removed":902.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_chen_hand_of_god_hot","skill":"chen_hand_of_god","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_hand_of_god','casts',{"at":595100,"views":[[595099,0,0,0],[595100,1,1,1],[595859,1,1,1],[595860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chen_hand_of_god" && r.cast===670 && r.actor===7);
   const expected={"key":"chen_hand_of_god","item":false,"actor":7,"point":[22000,10156],"aim":null,"origin":[22000,10156],"at":595100,"cast":670,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22001,10156]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_holy_persuasion','areas',{"at":95600,"views":[[95599,0,0,0],[95600,1,0,1],[134999,1,0,1],[135000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="chen_holy_persuasion" && r.cast===67 && r.owner===14764099);
   const expected={"key":"chen_holy_persuasion","actor":7,"cast":67,"owner":14764099,"point":[11400.531,20783.625],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_chen_zealot","axis":null,"phase":0,"normal":-1000,"from":95600};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_holy_persuasion','casts',{"at":93400,"views":[[93399,0,0,0],[93400,1,0,1],[94159,1,0,1],[94160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chen_holy_persuasion" && r.cast===67 && r.actor===7);
   const expected={"key":"chen_holy_persuasion","item":false,"actor":7,"point":[11820,21252],"aim":[12421,21202],"origin":[11820,21252],"at":93400,"cast":67,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11821,21252]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_martyrdom','casts',{"at":29267,"views":[[29266,0,0,0],[29267,1,0,0],[30026,1,0,0],[30027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chen_martyrdom" && r.cast===21 && r.actor===-1);
   const expected={"key":"chen_martyrdom","item":false,"actor":-1,"point":[11966,19376],"aim":[11523,19304],"origin":[11966,19376],"at":29267,"cast":21,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11967,19376]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_martyrdom','flights',{"at":29567,"views":[[29266,0,0,0],[29267,1,0,0],[29567,1,0,0],[29866,1,0,0],[29867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="chen_martyrdom" && r.cast===21 && r.handle===1073741881);
   const expected={"key":"chen_martyrdom","actor":-1,"target":4,"attack":false,"head":[11669.507462686568,19330.417910447763],"tail":[11847.804511278195,19357.954887218046],"cast":21,"handle":1073741881,"from":29267,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741882}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_martyrdom','hits',{"at":29933,"views":[[29932,0,0,0],[29933,1,0,0],[30292,1,0,0],[30293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="chen_martyrdom" && r.at===29933 && r.actor===-1 && r.target===4);
   const expected={"key":"chen_martyrdom","actor":-1,"at":29933,"target":4,"point":[11366,19263],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11367,19263]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_penitence','areas',{"at":23067,"views":[[23066,0,0,0],[23067,1,1,1],[29266,1,1,1],[29267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="chen_penitence" && r.cast===14 && r.owner===5030543);
   const expected={"key":"chen_penitence","actor":7,"cast":14,"owner":5030543,"point":[12343.906,19901.062],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":5000,"from":23067};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_penitence','badges',{"at":77400,"views":[[77399,0,0,0],[77400,1,1,1],[82399,1,1,1],[82400,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_chen_penitence");
   const status=statuses[0].find(s=>s.skill==="chen_penitence" && s.kind==="modifier_chen_penitence" && s.from===77.4);
   assert.ok(status);
   const interval={"from":77.4,"end":82.4,"target":0,"expectedEnd":82.4,"kind":"modifier_chen_penitence","skill":"chen_penitence","mask":15,"flags":0,"removed":82.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_chen_penitence","skill":"chen_penitence","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_penitence','casts',{"at":22800,"views":[[22799,0,0,0],[22800,1,1,1],[23559,1,1,1],[23560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chen_penitence" && r.cast===14 && r.actor===7);
   const expected={"key":"chen_penitence","item":false,"actor":7,"point":[12300,20112],"aim":[12310,19794],"origin":[12300,20112],"at":22800,"cast":14,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12301,20112]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_penitence','flights',{"at":22916,"views":[[22799,0,0,0],[22800,1,0,0],[22916,1,0,0],[23032,1,0,0],[23033,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="chen_penitence" && r.cast===14 && r.handle===1073741858);
   const expected={"key":"chen_penitence","actor":7,"target":4,"attack":false,"head":[12305.233082706767,19949.774436090225],"tail":[12300,20112],"cast":14,"handle":1073741858,"from":22800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741859}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_penitence','hits',{"at":23033,"views":[[23032,0,0,0],[23033,1,1,1],[23392,1,1,1],[23393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="chen_penitence" && r.at===23033 && r.actor===7 && r.target===4);
   const expected={"key":"chen_penitence","actor":7,"at":23033,"target":4,"point":[12310,19794],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12311,19794]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_zealot','areas',{"at":33433,"views":[[33432,0,0,0],[33433,1,0,1],[82466,1,0,1],[82467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="chen_zealot" && r.cast===24 && r.owner===15812333);
   const expected={"key":"chen_zealot","actor":7,"cast":24,"owner":15812333,"point":[12261.25,19739.625],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_chen_zealot","axis":null,"phase":0,"normal":-1000,"from":33433};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['chen_zealot','casts',{"at":33433,"views":[[33432,0,0,0],[33433,1,0,1],[34192,1,0,1],[34193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="chen_zealot" && r.cast===24 && r.actor===7);
   const expected={"key":"chen_zealot","item":false,"actor":7,"point":[12334,19782],"aim":null,"origin":[12334,19782],"at":33433,"cast":24,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12335,19782]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
