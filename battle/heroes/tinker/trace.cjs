// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['tinker_deploy_turrets','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tinker_deploy_turrets" && r.cast===897 && r.owner===0);
   const expected={"key":"tinker_deploy_turrets","actor":3,"cast":897,"owner":0,"point":[11359.116,19266.635],"radius":250,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(697400);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   const views=[[697399,0,0,0],[697400,1,1,0],[697674,1,1,0],[697675,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_deploy_turrets','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_deploy_turrets" && r.cast===1221 && r.handle===13831);
   const expected={"key":"tinker_deploy_turrets","actor":-1,"target":-1,"attack":false,"head":[9274.073271000001,16758.72414],"tail":[9257.5162542,17082.300828],"cast":1221,"handle":13831,"from":857867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(858167);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:13832}),assert.AssertionError);
   const views=[[857866,0,0,0],[857867,1,0,0],[858167,1,0,0],[858466,1,0,0],[858467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_keen_teleport','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_boots_of_travel_incoming");
   const status=statuses[0].find(s=>s.skill==="tinker_keen_teleport" && s.kind==="modifier_boots_of_travel_incoming" && s.from===2117.6);
   assert.ok(status);
   const interval={"from":2117.6,"end":2120.6,"target":0,"expectedEnd":null,"kind":"modifier_boots_of_travel_incoming","skill":"tinker_keen_teleport","mask":5,"flags":0,"removed":2120.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_boots_of_travel_incoming","skill":"tinker_keen_teleport","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2117600);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2117599,0,0,0],[2117600,1,1,0],[2120599,1,1,0],[2120600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_keen_teleport','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="tinker_keen_teleport" && r.cast===347);
   const expected={"key":"tinker_keen_teleport","actor":3,"cast":347,"dest":[9458,9976],"elapsed":1500,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(390633);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1501}),assert.AssertionError);
   const views=[[389132,0,0,0],[389133,1,1,1],[390633,1,1,1],[392132,1,1,1],[392133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_keen_teleport','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="tinker_keen_teleport" && r.cast===347 && r.actor===3);
   const expected={"key":"tinker_keen_teleport","cast":347,"origin":[15398,14941],"dest":[9458,9976],"actor":3,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(392133);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15399,14941]}),assert.AssertionError);
   const views=[[392132,0,0,0],[392133,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_laser','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_tinker_laser_blind");
   const status=statuses[3].find(s=>s.skill==="tinker_laser" && s.kind==="modifier_tinker_laser_blind" && s.from===2140.567);
   assert.ok(status);
   const interval={"from":2140.567,"end":2145.067,"target":3,"expectedEnd":2145.067,"kind":"modifier_tinker_laser_blind","skill":"tinker_laser","mask":15,"flags":0,"removed":2145.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_laser_blind","skill":"tinker_laser","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2140567);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2140566,0,0,0],[2140567,1,1,1],[2145066,1,1,1],[2145067,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_laser','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_laser" && r.cast===21 && r.handle===1073742145);
   const expected={"key":"tinker_laser","actor":3,"target":8,"attack":false,"head":[16173.631578947368,16202.857142857143],"tail":[16032.315789473685,16123.917293233082],"cast":21,"handle":1073742145,"from":59667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(60083);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742146}),assert.AssertionError);
   const views=[[59666,0,0,0],[59667,1,0,0],[60083,1,0,0],[60499,1,0,0],[60500,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tinker_march_of_the_machines" && r.cast===19 && r.owner===13666060);
   const expected={"key":"tinker_march_of_the_machines","actor":3,"cast":19,"owner":13666060,"point":[16354.656,16029.094],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":6000,"from":55067};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(55067);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[55066,0,0,0],[55067,1,1,1],[61066,1,1,1],[61067,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tinker_repair_bots");
   const status=statuses[0].find(s=>s.skill==="tinker_march_of_the_machines" && s.kind==="modifier_tinker_repair_bots" && s.from===1341.167);
   assert.ok(status);
   const interval={"from":1341.167,"end":1344.433,"target":0,"expectedEnd":1345.167,"kind":"modifier_tinker_repair_bots","skill":"tinker_march_of_the_machines","mask":15,"flags":0,"removed":1344.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_repair_bots","skill":"tinker_march_of_the_machines","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1341167);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1341166,0,0,0],[1341167,1,1,1],[1344432,1,1,1],[1344433,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_march_of_the_machines" && r.cast===19 && r.handle===208);
   const expected={"key":"tinker_march_of_the_machines","actor":3,"target":-1,"attack":false,"head":[16458.764509,16671.529948],"tail":[16502.2146202,16757.134194399998],"cast":19,"handle":208,"from":56000,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(56700);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:209}),assert.AssertionError);
   const views=[[55999,0,0,0],[56000,1,0,0],[56700,1,0,0],[57399,1,0,0],[57400,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_rearm','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_tinker_rearm");
   const status=statuses[3].find(s=>s.skill==="tinker_rearm" && s.kind==="modifier_tinker_rearm" && s.from===379.1);
   assert.ok(status);
   const interval={"from":379.1,"end":381.867,"target":3,"expectedEnd":381.85,"kind":"modifier_tinker_rearm","skill":"tinker_rearm","mask":15,"flags":0,"removed":381.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_rearm","skill":"tinker_rearm","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(379100);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[379099,0,0,0],[379100,1,1,1],[381866,1,1,1],[381867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_rearm','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="tinker_rearm" && r.cast===329);
   const expected={"key":"tinker_rearm","actor":3,"cast":329,"dest":null,"elapsed":1383,"normal":2750};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(380483);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1384}),assert.AssertionError);
   const views=[[379099,0,0,0],[379100,1,1,1],[380483,1,1,1],[381866,1,1,1],[381867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_warp_grenade','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_tinker_warp_grenade");
   const status=statuses[3].find(s=>s.skill==="tinker_warp_grenade" && s.kind==="modifier_tinker_warp_grenade" && s.from===2323.367);
   assert.ok(status);
   const interval={"from":2323.367,"end":2326.367,"target":3,"expectedEnd":2326.367,"kind":"modifier_tinker_warp_grenade","skill":"tinker_warp_grenade","mask":15,"flags":0,"removed":2326.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tinker_warp_grenade","skill":"tinker_warp_grenade","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2323367);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2323366,0,0,0],[2323367,1,1,1],[2326366,1,1,0],[2326367,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_warp_grenade','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tinker_warp_grenade" && r.cast===1802 && r.handle===1073760997);
   const expected={"key":"tinker_warp_grenade","actor":3,"target":6,"attack":false,"head":[11846.283582089553,22845.089552238805],"tail":[11868.746268656716,22506.462686567163],"cast":1802,"handle":1073760997,"from":1119400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(1119733);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073760998}),assert.AssertionError);
   const views=[[1119399,0,0,0],[1119400,1,0,0],[1119733,1,0,0],[1120066,1,0,0],[1120067,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
