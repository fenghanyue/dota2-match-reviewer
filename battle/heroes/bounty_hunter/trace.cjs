// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['bounty_hunter_big_game_hunter','badges',{"at":48500,"views":[[48499,0,0,0],[48500,1,1,1],[98166,1,1,1],[98167,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bounty_hunter_big_game_hunter_tracks");
   const status=statuses[0].find(s=>s.skill==="bounty_hunter_big_game_hunter" && s.kind==="modifier_bounty_hunter_big_game_hunter_tracks" && s.from===48.5 && s.auraSerial===6043);
   assert.ok(status);
   const interval={"from":48.5,"end":98.167,"target":0,"expectedEnd":49,"kind":"modifier_bounty_hunter_big_game_hunter_tracks","skill":"bounty_hunter_big_game_hunter","mask":15,"flags":8,"removed":98.167,"auraSerial":6043};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bounty_hunter_big_game_hunter_tracks","skill":"bounty_hunter_big_game_hunter","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bounty_hunter_jinada','actions',{"at":511233,"views":[[511232,0,0,0],[511233,1,0,1],[511992,1,0,1],[511993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="bounty_hunter_jinada" && r.at===511233);
   const expected={"key":"bounty_hunter_jinada","actor":7,"point":[17924,18754],"at":511233,"type":2};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:511234}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bounty_hunter_shuriken_toss','flights',{"at":351766,"views":[[351732,0,0,0],[351733,1,0,0],[351766,1,0,0],[351799,1,0,0],[351800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="bounty_hunter_shuriken_toss" && r.cast===-1 && r.handle===1073744342);
   const expected={"key":"bounty_hunter_shuriken_toss","actor":-1,"target":3,"attack":false,"head":[16493,16429],"tail":[16493,16462],"cast":-1,"handle":1073744342,"from":351733,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073744343}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bounty_hunter_track','badges',{"at":492100,"views":[[492099,0,0,0],[492100,1,1,1],[517099,1,0,1],[517100,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bounty_hunter_track");
   const status=statuses[0].find(s=>s.skill==="bounty_hunter_track" && s.kind==="modifier_bounty_hunter_track" && s.from===492.1);
   assert.ok(status);
   const interval={"from":492.1,"end":517.1,"target":0,"expectedEnd":517.1,"kind":"modifier_bounty_hunter_track","skill":"bounty_hunter_track","mask":15,"flags":0,"removed":539.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bounty_hunter_track","skill":"bounty_hunter_track","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bounty_hunter_wind_walk','badges',{"at":511233,"views":[[511232,0,0,0],[511233,1,1,1],[512166,1,1,1],[512167,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="bounty_hunter_wind_walk" && s.kind==="modifier_stunned" && s.from===511.233);
   assert.ok(status);
   const interval={"from":511.233,"end":512.167,"target":0,"expectedEnd":512.133,"kind":"modifier_stunned","skill":"bounty_hunter_wind_walk","mask":15,"flags":0,"removed":512.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"bounty_hunter_wind_walk","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bounty_hunter_shuriken_toss','casts',{"at":351433,"views":[[351432,0,0,0],[351433,1,1,1],[352192,1,1,1],[352193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bounty_hunter_shuriken_toss" && r.cast===187 && r.actor===7);
   const expected={"key":"bounty_hunter_shuriken_toss","item":false,"actor":7,"point":[16637,16876],"aim":[16493,16462],"origin":[16637,16876],"at":351433,"cast":187,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16638,16876]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bounty_hunter_shuriken_toss','hits',{"at":351867,"views":[[351866,0,0,0],[351867,1,1,1],[352226,1,1,1],[352227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="bounty_hunter_shuriken_toss" && r.at===351867 && r.actor===7 && r.target===3);
   const expected={"key":"bounty_hunter_shuriken_toss","actor":7,"at":351867,"target":3,"point":[16492,16402],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16493,16402]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
