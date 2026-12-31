// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['windrunner_focusfire','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_windrunner_focusfire");
   const status=statuses[1].find(s=>s.skill==="windrunner_focusfire" && s.kind==="modifier_windrunner_focusfire" && s.from===552.067);
   assert.ok(status);
   const interval={"from":552.067,"end":553.767,"target":1,"expectedEnd":572.067,"kind":"modifier_windrunner_focusfire","skill":"windrunner_focusfire","mask":15,"flags":0,"removed":553.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_windrunner_focusfire","skill":"windrunner_focusfire","rank":4,"benefit":true,"detail":"wr-focus"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(552067);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[552066,0,0,0],[552067,1,1,1],[553766,1,1,1],[553767,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_powershot','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="windrunner_powershot" && r.cast===72);
   const expected={"key":"windrunner_powershot","actor":1,"cast":72,"dest":null,"elapsed":500,"normal":1000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(94100);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:501}),assert.AssertionError);
   const views=[[93599,0,0,0],[93600,1,1,1],[94100,1,1,1],[94599,1,1,1],[94600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_powershot','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="windrunner_powershot" && r.cast===72 && r.handle===465);
   const expected={"key":"windrunner_powershot","actor":1,"target":-1,"attack":false,"head":[21698.766499999998,13089.95755],"tail":[22371.76658,12834.084646],"cone":[23100.85,12556.889,125,125],"cast":72,"handle":465,"from":94600,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(95100);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:466}),assert.AssertionError);
   const views=[[94599,0,0,0],[94600,1,0,0],[95100,1,0,0],[95599,1,0,0],[95600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_shackleshot','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_windrunner_shackle_shot");
   const status=statuses[5].find(s=>s.skill==="windrunner_shackleshot" && s.kind==="modifier_windrunner_shackle_shot" && s.from===1142.633);
   assert.ok(status);
   const interval={"from":1142.633,"end":1143.7,"target":5,"expectedEnd":1144.383,"kind":"modifier_windrunner_shackle_shot","skill":"windrunner_shackleshot","mask":15,"flags":0,"removed":1143.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_windrunner_shackle_shot","skill":"windrunner_shackleshot","rank":1,"benefit":false,"detail":"wr-shackle"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1142633);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1142632,0,0,0],[1142633,1,1,1],[1143699,1,1,1],[1143700,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_shackleshot','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="windrunner_shackleshot" && r.cast===36 && r.handle===1073741992);
   const expected={"key":"windrunner_shackleshot","actor":1,"target":6,"attack":false,"head":[22025.120300751878,10930.338345864662],"tail":[21753.54887218045,10810.812030075187],"cast":36,"handle":1073741992,"from":51000,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(51300);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741993}),assert.AssertionError);
   const views=[[50999,0,0,0],[51000,1,0,0],[51300,1,0,0],[51599,0,0,0],[51600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_tailwind','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="windrunner_tailwind");
   const expected={"key":"windrunner_tailwind"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(51000);
   assert.ok(innate);
   verify(innate);
   const first={"serial":4767,"at":51,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[50999,1,1,0],[51000,1,1,0],[53466,1,1,0],[53467,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_windrun','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_windrunner_windrun");
   const status=statuses[1].find(s=>s.skill==="windrunner_windrun" && s.kind==="modifier_windrunner_windrun" && s.from===157.233);
   assert.ok(status);
   const interval={"from":157.233,"end":160.233,"target":1,"expectedEnd":160.233,"kind":"modifier_windrunner_windrun","skill":"windrunner_windrun","mask":5,"flags":0,"removed":160.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_windrunner_windrun","skill":"windrunner_windrun","rank":4,"benefit":true,"detail":"wr-run"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(157233);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[157232,0,0,0],[157233,1,1,0],[160232,1,1,0],[160233,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_powershot','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="windrunner_powershot" && r.cast===72 && r.actor===1);
   const expected={"key":"windrunner_powershot","item":false,"actor":1,"point":[23101,12557],"aim":null,"origin":[23101,12557],"at":93600,"cast":72,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(93600);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23102,12557]}),assert.AssertionError);
   const views=[[93599,0,0,0],[93600,1,1,1],[94359,1,1,1],[94360,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_powershot','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="windrunner_powershot" && r.at===94733 && r.actor===1 && r.target===6);
   const expected={"key":"windrunner_powershot","actor":1,"at":94733,"target":6,"point":[22578,12641],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(94733);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22579,12641]}),assert.AssertionError);
   const views=[[94732,0,0,0],[94733,1,1,1],[95092,1,1,1],[95093,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['windrunner_shackleshot','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="windrunner_shackleshot" && r.cast===36 && r.actor===1);
   const expected={"key":"windrunner_shackleshot","item":false,"actor":1,"point":[21574,10726],"aim":[22379,11117],"origin":[21574,10726],"at":50967,"cast":36,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(50967);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21575,10726]}),assert.AssertionError);
   const views=[[50966,0,0,0],[50967,1,1,1],[51532,1,1,1],[51533,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['windrunner_gale_force','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="windrunner_gale_force" && r.cast===2015 && r.owner===1608435);
   const expected={"key":"windrunner_gale_force","actor":8,"cast":2015,"owner":1608435,"point":[16516.219,16785.812],"radius":900,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":[16563,17685],"phase":0,"normal":3000,"from":2546400};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(2546400);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:901}),assert.AssertionError);
   const views=[[2546399,0,0,0],[2546400,1,1,1],[2549433,1,0,1],[2549434,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
