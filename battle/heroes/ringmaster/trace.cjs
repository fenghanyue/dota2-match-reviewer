// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_impalement','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ringmaster_impalement" && r.cast===2 && r.handle===9);
   const expected={"key":"ringmaster_impalement","actor":3,"target":-1,"attack":false,"head":[17216.8355964,15285.664907],"tail":[17025.015404399997,15024.549947],"cast":2,"handle":9,"from":2067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(2500);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:10}),assert.AssertionError);
   const views=[[2066,0,0,0],[2067,1,1,0],[2500,1,1,0],[2932,1,1,0],[2933,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_strongman_tonic','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ringmaster_strongman_tonic" && r.cast===133 && r.handle===1073743129);
   const expected={"key":"ringmaster_strongman_tonic","actor":3,"target":1,"attack":false,"head":[22096,10371],"tail":[21984,10453],"cast":133,"handle":1073743129,"from":216400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(216500);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073743130}),assert.AssertionError);
   const views=[[216399,0,0,0],[216400,1,1,0],[216500,1,1,0],[216599,1,1,0],[216600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_summon_unicycle','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_ringmaster_unicycle_movement");
   const status=statuses[3].find(s=>s.skill==="ringmaster_summon_unicycle" && s.kind==="modifier_ringmaster_unicycle_movement" && s.from===429.867);
   assert.ok(status);
   const interval={"from":429.867,"end":431.133,"target":3,"expectedEnd":444.867,"kind":"modifier_ringmaster_unicycle_movement","skill":"ringmaster_summon_unicycle","mask":13,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_unicycle_movement","skill":"ringmaster_summon_unicycle","rank":4,"benefit":true,"detail":"rm-ride"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(429867);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[429866,0,0,0],[429867,1,1,0],[431132,1,1,0],[431133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_tame_the_beasts','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ringmaster_tame_the_beasts" && r.cast===46 && r.owner===0);
   const expected={"key":"ringmaster_tame_the_beasts","actor":3,"cast":46,"owner":0,"point":[22958.135,12759.102],"radius":200,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(108933);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:201}),assert.AssertionError);
   const views=[[108932,0,0,0],[108933,1,1,0],[109207,1,1,0],[109208,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_tame_the_beasts','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ringmaster_tame_the_beasts_fear");
   const status=statuses[5].find(s=>s.skill==="ringmaster_tame_the_beasts" && s.kind==="modifier_ringmaster_tame_the_beasts_fear" && s.from===241.8);
   assert.ok(status);
   const interval={"from":241.8,"end":242.6,"target":5,"expectedEnd":242.6,"kind":"modifier_ringmaster_tame_the_beasts_fear","skill":"ringmaster_tame_the_beasts","mask":15,"flags":1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_tame_the_beasts_fear","skill":"ringmaster_tame_the_beasts","rank":1,"benefit":false,"detail":"rm-fear"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(241800);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[241799,0,0,0],[241800,1,1,1],[242599,1,1,1],[242600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_tame_the_beasts','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="ringmaster_tame_the_beasts" && r.cast===46);
   const expected={"key":"ringmaster_tame_the_beasts","actor":3,"cast":46,"dest":null,"elapsed":500,"normal":1000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(108233);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:501}),assert.AssertionError);
   const views=[[107732,0,0,0],[107733,1,1,1],[108233,1,1,1],[108732,1,1,1],[108733,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_the_box','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_ringmaster_the_box_buff");
   const status=statuses[0].find(s=>s.skill==="ringmaster_the_box" && s.kind==="modifier_ringmaster_the_box_buff" && s.from===1568.133);
   assert.ok(status);
   const interval={"from":1568.133,"end":1570.533,"target":0,"expectedEnd":1570.533,"kind":"modifier_ringmaster_the_box_buff","skill":"ringmaster_the_box","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_the_box_buff","skill":"ringmaster_the_box","rank":4,"benefit":true,"detail":"rm-box"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1568133);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1568132,0,0,0],[1568133,1,1,1],[1570532,1,1,1],[1570533,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_wheel','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ringmaster_wheel" && r.cast===398 && r.owner===755842);
   const expected={"key":"ringmaster_wheel","actor":3,"cast":398,"owner":755842,"point":[22876.217,12265.057],"radius":500,"impact":true,"phase":0,"from":522800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(522800);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:501}),assert.AssertionError);
   const views=[[522799,1,1,0],[522800,1,1,0],[523074,1,1,0],[523075,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_wheel','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ringmaster_wheel" && r.cast===398 && r.handle===3355);
   const expected={"key":"ringmaster_wheel","actor":3,"target":-1,"attack":false,"head":[22938.675929,11845.85434],"tail":[22981.1183858,11560.998868],"cast":398,"handle":3355,"from":518200,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(518500);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:3356}),assert.AssertionError);
   const views=[[518199,0,0,0],[518200,1,1,0],[518500,1,1,0],[518799,1,1,0],[518800,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_whoopee_cushion','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="ringmaster_whoopee_cushion" && r.cast===403 && r.actor===3);
   const expected={"key":"ringmaster_whoopee_cushion","cast":403,"origin":[23109,11745],"dest":[23519,11744],"actor":3,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(521267);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[23110,11745]}),assert.AssertionError);
   const views=[[520932,0,0,0],[520933,1,1,0],[521266,1,1,0],[521267,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['ringmaster_spotlight','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ringmaster_spotlight" && r.cast===2601 && r.owner===8930855);
   const expected={"key":"ringmaster_spotlight","actor":3,"cast":2601,"owner":8930855,"point":[22563.25,17879.188],"radius":725,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"remaining":8337,"phase":0,"normal":8337,"from":2437300};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(2437300);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:726}),assert.AssertionError);
   const views=[[2437299,0,0,0],[2437300,1,1,0],[2445666,1,1,0],[2445667,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_wheel','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ringmaster_wheel_knockback");
   const status=statuses[5].find(s=>s.skill==="ringmaster_wheel" && s.kind==="modifier_ringmaster_wheel_knockback" && s.from===679.067);
   assert.ok(status);
   const interval={"from":679.067,"end":679.4,"target":5,"expectedEnd":679.417,"kind":"modifier_ringmaster_wheel_knockback","skill":"ringmaster_wheel","mask":15,"flags":1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ringmaster_wheel_knockback","skill":"ringmaster_wheel","rank":1,"benefit":false,"detail":"rm-knock"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(679067);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[679066,0,0,0],[679067,1,1,1],[679399,1,1,1],[679400,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
