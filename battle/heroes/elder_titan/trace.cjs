// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166599963':[
  ['elder_titan_ancestral_spirit','areas',{"at":92400,"views":[[92399,0,0,0],[92400,1,1,1],[100799,1,1,1],[100800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="elder_titan_ancestral_spirit" && r.cast===37 && r.owner===14467479);
   const expected={"key":"elder_titan_ancestral_spirit","actor":9,"cast":37,"owner":14467479,"point":[21644.875,10918.0625],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_elder_titan_ancestral_spirit","axis":null,"phase":0,"normal":10000,"from":92400};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_ancestral_spirit','badges',{"at":100800,"views":[[100799,0,0,0],[100800,1,1,1],[110799,1,1,1],[110800,0,0,0]],"slot":9},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(9)||[]).filter(r=>r.key==="modifier_elder_titan_ancestral_spirit_buff");
   const status=statuses[9].find(s=>s.skill==="elder_titan_ancestral_spirit" && s.kind==="modifier_elder_titan_ancestral_spirit_buff" && s.from===100.8);
   assert.ok(status);
   const interval={"from":100.8,"end":110.8,"target":9,"expectedEnd":110.8,"kind":"modifier_elder_titan_ancestral_spirit_buff","skill":"elder_titan_ancestral_spirit","mask":15,"flags":0,"removed":110.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_elder_titan_ancestral_spirit_buff","skill":"elder_titan_ancestral_spirit","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_earth_splitter','badges',{"at":691367,"views":[[691366,0,0,0],[691367,1,1,1],[694366,1,1,1],[694367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_elder_titan_earth_splitter");
   const status=statuses[0].find(s=>s.skill==="elder_titan_earth_splitter" && s.kind==="modifier_elder_titan_earth_splitter" && s.from===691.367);
   assert.ok(status);
   const interval={"from":691.367,"end":694.367,"target":0,"expectedEnd":694.367,"kind":"modifier_elder_titan_earth_splitter","skill":"elder_titan_earth_splitter","mask":15,"flags":0,"removed":694.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_elder_titan_earth_splitter","skill":"elder_titan_earth_splitter","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_echo_stomp','badges',{"at":11533,"views":[[11532,0,0,0],[11533,1,1,1],[13532,1,1,1],[13533,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_elder_titan_echo_stomp");
   const status=statuses[0].find(s=>s.skill==="elder_titan_echo_stomp" && s.kind==="modifier_elder_titan_echo_stomp" && s.from===11.533);
   assert.ok(status);
   const interval={"from":11.533,"end":13.533,"target":0,"expectedEnd":13.533,"kind":"modifier_elder_titan_echo_stomp","skill":"elder_titan_echo_stomp","mask":15,"flags":0,"removed":13.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_elder_titan_echo_stomp","skill":"elder_titan_echo_stomp","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_echo_stomp','channels',{"at":10883,"views":[[10232,0,0,0],[10233,1,0,1],[10883,1,0,1],[11532,1,0,1],[11533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="elder_titan_echo_stomp" && r.cast===2);
   const expected={"key":"elder_titan_echo_stomp","actor":9,"cast":2,"dest":null,"elapsed":650,"normal":1300};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:651}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_momentum','badges',{"at":1292133,"views":[[1292132,0,0,0],[1292133,1,1,1],[1295799,1,1,1],[1295800,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_elder_titan_momentum");
   const status=statuses[1].find(s=>s.skill==="elder_titan_momentum" && s.kind==="modifier_elder_titan_momentum" && s.from===1292.133);
   assert.ok(status);
   const interval={"from":1292.133,"end":1295.8,"target":1,"expectedEnd":null,"kind":"modifier_elder_titan_momentum","skill":"elder_titan_momentum","mask":15,"flags":0,"removed":1295.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_elder_titan_momentum","skill":"elder_titan_momentum","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_natural_order','badges',{"at":339067,"views":[[339066,0,0,0],[339067,1,1,1],[346399,1,0,1],[346400,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_elder_titan_natural_order_armor");
   const status=statuses[0].find(s=>s.skill==="elder_titan_natural_order" && s.kind==="modifier_elder_titan_natural_order_armor" && s.from===339.067 && s.auraSerial===9410);
   assert.ok(status);
   const interval={"from":339.067,"end":346.4,"target":0,"expectedEnd":340.16700000000003,"kind":"modifier_elder_titan_natural_order_armor","skill":"elder_titan_natural_order","mask":15,"flags":8,"removed":346.4,"auraSerial":9410};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_elder_titan_natural_order_armor","skill":"elder_titan_natural_order","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_natural_order_spirit','badges',{"at":330667,"views":[[330666,0,0,0],[330667,1,0,0],[332966,1,0,0],[332967,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_elder_titan_natural_order_magic_resistance");
   const status=statuses[0].find(s=>s.skill==="elder_titan_natural_order_spirit" && s.kind==="modifier_elder_titan_natural_order_magic_resistance" && s.from===330.667 && s.auraSerial===9220);
   assert.ok(status);
   const interval={"from":330.667,"end":332.967,"target":0,"expectedEnd":331.767,"kind":"modifier_elder_titan_natural_order_magic_resistance","skill":"elder_titan_natural_order_spirit","mask":15,"flags":8,"removed":332.967,"auraSerial":9220};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_elder_titan_natural_order_magic_resistance","skill":"elder_titan_natural_order_spirit","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_ancestral_spirit','casts',{"at":92400,"views":[[92399,0,0,0],[92400,1,1,1],[93159,1,1,1],[93160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="elder_titan_ancestral_spirit" && r.cast===37 && r.actor===9);
   const expected={"key":"elder_titan_ancestral_spirit","item":false,"actor":9,"point":[22407,11197],"aim":null,"origin":[22407,11197],"at":92400,"cast":37,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22408,11197]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_ancestral_spirit','hits',{"at":92500,"views":[[92499,0,0,0],[92500,1,1,1],[92859,1,1,0],[92860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="elder_titan_ancestral_spirit" && r.at===92500 && r.actor===9 && r.target===0);
   const expected={"key":"elder_titan_ancestral_spirit","actor":9,"at":92500,"target":0,"point":[21522,10726],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21523,10726]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_echo_stomp','casts',{"at":10233,"views":[[10232,0,0,0],[10233,1,0,1],[10992,1,0,1],[10993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="elder_titan_echo_stomp" && r.cast===2 && r.actor===9);
   const expected={"key":"elder_titan_echo_stomp","item":false,"actor":9,"point":[17731,13182],"aim":null,"origin":[17731,13182],"at":10233,"cast":2,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17732,13182]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['elder_titan_echo_stomp','hits',{"at":99267,"views":[[99266,0,0,0],[99267,1,1,1],[99626,1,1,1],[99627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="elder_titan_echo_stomp" && r.at===99267 && r.actor===9 && r.target===1);
   const expected={"key":"elder_titan_echo_stomp","actor":9,"at":99267,"target":1,"point":[21904,10685],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21905,10685]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
