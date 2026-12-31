// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['lich_chain_frost','casts',{"at":861900,"views":[[861899,0,0,0],[861900,1,1,1],[862659,1,1,1],[862660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lich_chain_frost" && r.cast===2493 && r.actor===8);
   const expected={"key":"lich_chain_frost","item":false,"actor":8,"point":[20742,15943],"aim":[20007,15725],"origin":[20742,15943],"at":861900,"cast":2493,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20743,15943]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_chain_frost','hits',{"at":862633,"views":[[862632,0,0,0],[862633,1,1,1],[862992,1,1,1],[862993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="lich_chain_frost" && r.at===862633 && r.actor===8 && r.target===4);
   const expected={"key":"lich_chain_frost","actor":8,"at":862633,"target":4,"point":[20007,15725],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20008,15725]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_ice_spire','casts',{"at":1164600,"views":[[1164599,0,0,0],[1164600,1,1,1],[1165359,1,1,1],[1165360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lich_ice_spire" && r.cast===3505 && r.actor===8);
   const expected={"key":"lich_ice_spire","item":false,"actor":8,"point":[13994,22259],"aim":null,"origin":[13994,22259],"at":1164600,"cast":3505,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13995,22259]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_sinister_gaze','casts',{"at":671567,"views":[[671566,0,0,0],[671567,1,1,1],[672326,1,1,1],[672327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lich_sinister_gaze" && r.cast===1917 && r.actor===8);
   const expected={"key":"lich_sinister_gaze","item":false,"actor":8,"point":[22708,13099],"aim":[22918,12619],"origin":[22708,13099],"at":671567,"cast":1917,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22709,13099]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['lich_chain_frost','badges',{"at":525067,"views":[[525066,0,0,0],[525067,1,1,1],[527566,1,1,1],[527567,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_lich_chainfrost_slow");
   const status=statuses[5].find(s=>s.skill==="lich_chain_frost" && s.kind==="modifier_lich_chainfrost_slow" && s.from===525.067);
   assert.ok(status);
   const interval={"from":525.067,"end":527.567,"target":5,"expectedEnd":527.567,"kind":"modifier_lich_chainfrost_slow","skill":"lich_chain_frost","mask":15,"flags":0,"removed":527.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lich_chainfrost_slow","skill":"lich_chain_frost","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_chain_frost','flights',{"at":524816,"views":[[524532,0,0,0],[524533,1,0,0],[524816,1,0,0],[525099,1,0,0],[525100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="lich_chain_frost" && r.cast===426 && r.handle===1073745791);
   const expected={"key":"lich_chain_frost","actor":0,"target":5,"attack":false,"head":[12366.812030075187,20393.864661654134],"tail":[12216.586466165414,20508.9022556391],"cast":426,"handle":1073745791,"from":524533,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745792}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_frost_nova','badges',{"at":105767,"views":[[105766,0,0,0],[105767,1,1,1],[109766,1,1,1],[109767,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_lich_frostnova_slow");
   const status=statuses[5].find(s=>s.skill==="lich_frost_nova" && s.kind==="modifier_lich_frostnova_slow" && s.from===105.767);
   assert.ok(status);
   const interval={"from":105.767,"end":109.767,"target":5,"expectedEnd":109.767,"kind":"modifier_lich_frostnova_slow","skill":"lich_frost_nova","mask":15,"flags":0,"removed":109.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lich_frostnova_slow","skill":"lich_frost_nova","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_frost_shield','badges',{"at":288467,"views":[[288466,0,0,0],[288467,1,1,1],[292466,1,1,1],[292467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_lich_frost_shield");
   const status=statuses[0].find(s=>s.skill==="lich_frost_shield" && s.kind==="modifier_lich_frost_shield" && s.from===288.467);
   assert.ok(status);
   const interval={"from":288.467,"end":292.467,"target":0,"expectedEnd":292.467,"kind":"modifier_lich_frost_shield","skill":"lich_frost_shield","mask":15,"flags":0,"removed":292.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lich_frost_shield","skill":"lich_frost_shield","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_ice_spire','areas',{"at":1308533,"views":[[1308499,0,0,0],[1308500,1,1,0],[1308533,1,1,0],[1323532,1,1,0],[1323533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lich_ice_spire" && r.cast===1519 && r.owner===345766);
   const expected={"key":"lich_ice_spire","actor":0,"cast":1519,"owner":345766,"point":[13766.969,14360.031],"radius":550,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_lich_ice_spire","axis":null,"phase":0.033,"normal":15000,"from":1308500};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:551}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_ice_spire','badges',{"at":1901467,"views":[[1901466,0,0,0],[1901467,1,1,1],[1904799,1,1,1],[1904800,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_lich_ice_spire_debuff");
   const status=statuses[5].find(s=>s.skill==="lich_ice_spire" && s.kind==="modifier_lich_ice_spire_debuff" && s.from===1901.467 && s.auraSerial===66104);
   assert.ok(status);
   const interval={"from":1901.467,"end":1904.8,"target":5,"expectedEnd":1901.967,"kind":"modifier_lich_ice_spire_debuff","skill":"lich_ice_spire","mask":15,"flags":8,"removed":1904.8,"auraSerial":66104};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lich_ice_spire_debuff","skill":"lich_ice_spire","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_sinister_gaze','badges',{"at":182633,"views":[[182632,0,0,0],[182633,1,1,1],[183666,1,0,1],[183667,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_lich_sinister_gaze");
   const status=statuses[5].find(s=>s.skill==="lich_sinister_gaze" && s.kind==="modifier_lich_sinister_gaze" && s.from===182.633);
   assert.ok(status);
   const interval={"from":182.633,"end":183.667,"target":5,"expectedEnd":183.733,"kind":"modifier_lich_sinister_gaze","skill":"lich_sinister_gaze","mask":15,"flags":4,"removed":183.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lich_sinister_gaze","skill":"lich_sinister_gaze","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lich_sinister_gaze','channels',{"at":113117,"views":[[112566,0,0,0],[112567,1,1,1],[113117,1,1,1],[113666,1,1,1],[113667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="lich_sinister_gaze" && r.cast===40);
   const expected={"key":"lich_sinister_gaze","actor":0,"cast":40,"dest":null,"elapsed":550,"normal":1100};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:551}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
