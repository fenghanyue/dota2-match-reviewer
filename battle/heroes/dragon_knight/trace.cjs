// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['dragon_knight_breathe_fire','flights',{"at":147167,"views":[[146866,0,0,0],[146867,1,1,0],[147167,1,1,0],[147466,1,1,0],[147467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="dragon_knight_breathe_fire" && r.cast===124 && r.handle===838);
   const expected={"key":"dragon_knight_breathe_fire","actor":4,"target":-1,"attack":false,"head":[10483.72859,21528.5241],"tail":[10350.167318,21243.37362],"cone":[10316.777,21172.086,150,202.47999873562634],"cast":124,"handle":838,"from":146867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:839}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_dragon_tail','areas',{"at":6567,"views":[[6566,0,0,0],[6567,1,1,1],[6841,1,1,1],[6842,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="dragon_knight_dragon_tail" && r.cast===3 && r.owner===7094566);
   const expected={"key":"dragon_knight_dragon_tail","actor":4,"cast":3,"owner":7094566,"point":[14371.656,16541.344],"radius":50,"impact":true,"from":6567,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:51}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_dragon_tail','badges',{"at":236967,"views":[[236966,0,0,0],[236967,1,1,1],[238966,1,1,1],[238967,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[5].find(s=>s.skill==="dragon_knight_dragon_tail" && s.kind==="modifier_stunned" && s.from===236.967);
   assert.ok(status);
   const interval={"from":236.967,"end":238.967,"target":5,"expectedEnd":238.967,"kind":"modifier_stunned","skill":"dragon_knight_dragon_tail","mask":15,"flags":1,"removed":238.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"dragon_knight_dragon_tail","rank":1,"detail":"dragon-tail"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_dragon_tail','flights',{"at":514033,"views":[[513866,0,0,0],[513867,1,1,0],[514033,1,1,0],[514199,1,1,0],[514200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="dragon_knight_dragon_tail" && r.cast===544 && r.handle===1073745189);
   const expected={"key":"dragon_knight_dragon_tail","actor":4,"target":7,"attack":false,"head":[11812.338345864662,20829.61654135338],"tail":[11705,21072],"cast":544,"handle":1073745189,"from":513867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745190}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_fireball','areas',{"at":1059733,"views":[[1059732,0,0,0],[1059733,1,1,0],[1065732,1,1,0],[1065733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="dragon_knight_fireball" && r.cast===1435 && r.owner===10143987);
   const expected={"key":"dragon_knight_fireball","actor":4,"cast":1435,"owner":10143987,"point":[11491.609,16365.392],"radius":335,"from":1059733,"remaining":6000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:336}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_wyrms_wrath','badges',{"at":980967,"views":[[980966,0,0,0],[980967,1,1,1],[982499,1,1,1],[982500,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_dragon_knight_corrosive_breath_dot");
   const status=statuses[5].find(s=>s.skill==="dragon_knight_wyrms_wrath" && s.kind==="modifier_dragon_knight_corrosive_breath_dot" && s.from===980.967);
   assert.ok(status);
   const interval={"from":980.967,"end":982.5,"target":5,"expectedEnd":983.967,"kind":"modifier_dragon_knight_corrosive_breath_dot","skill":"dragon_knight_wyrms_wrath","mask":15,"flags":0,"removed":982.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dragon_knight_corrosive_breath_dot","skill":"dragon_knight_wyrms_wrath","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_breathe_fire','casts',{"at":146867,"views":[[146866,0,0,0],[146867,1,1,1],[147626,1,1,1],[147627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dragon_knight_breathe_fire" && r.cast===124 && r.actor===4);
   const expected={"key":"dragon_knight_breathe_fire","item":false,"actor":4,"point":[10319,21199],"aim":null,"origin":[10319,21199],"at":146867,"cast":124,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10320,21199]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_breathe_fire','hits',{"at":147167,"views":[[147166,0,0,0],[147167,1,1,1],[147526,1,1,1],[147527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dragon_knight_breathe_fire" && r.at===147167 && r.actor===4 && r.target===8);
   const expected={"key":"dragon_knight_breathe_fire","actor":4,"at":147167,"target":8,"point":[10699,21666],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10700,21666]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_dragon_tail','casts',{"at":6567,"views":[[6566,0,0,0],[6567,1,1,1],[7326,1,1,1],[7327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dragon_knight_dragon_tail" && r.cast===3 && r.actor===4);
   const expected={"key":"dragon_knight_dragon_tail","item":false,"actor":4,"point":[14487,16769],"aim":[14372,16541],"origin":[14487,16769],"at":6567,"cast":3,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14488,16769]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_dragon_tail','hits',{"at":6567,"views":[[6566,0,0,0],[6567,1,1,1],[6926,1,1,1],[6927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dragon_knight_dragon_tail" && r.at===6567 && r.actor===4 && r.target===6);
   const expected={"key":"dragon_knight_dragon_tail","actor":4,"at":6567,"target":6,"point":[14372,16541],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14373,16541]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_elder_dragon_form','casts',{"at":508000,"views":[[507999,0,0,0],[508000,1,1,1],[508759,1,1,1],[508760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dragon_knight_elder_dragon_form" && r.cast===530 && r.actor===4);
   const expected={"key":"dragon_knight_elder_dragon_form","item":false,"actor":4,"point":[11027,21210],"aim":null,"origin":[11027,21210],"at":508000,"cast":530,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11028,21210]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dragon_knight_fireball','casts',{"at":1059733,"views":[[1059732,0,0,0],[1059733,1,1,0],[1060492,1,1,0],[1060493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dragon_knight_fireball" && r.cast===1435 && r.actor===4);
   const expected={"key":"dragon_knight_fireball","item":false,"actor":4,"point":[12015,16589],"aim":null,"origin":[12015,16589],"at":1059733,"cast":1435,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12016,16589]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
