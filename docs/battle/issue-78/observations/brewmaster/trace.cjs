// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169039960':[
  ['brewmaster_cinder_brew','areas',{"at":136933,"views":[[136932,0,0,0],[136933,1,1,0],[137207,1,1,0],[137208,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="brewmaster_cinder_brew" && r.cast===83 && r.owner===0);
   const expected={"key":"brewmaster_cinder_brew","actor":1,"cast":83,"owner":0,"point":[10791.16,19301.783],"radius":400,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_cinder_brew','casts',{"at":136533,"views":[[136532,0,0,0],[136533,1,1,1],[137292,1,1,1],[137293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="brewmaster_cinder_brew" && r.cast===83 && r.actor===1);
   const expected={"key":"brewmaster_cinder_brew","item":false,"actor":1,"point":[10396,19225],"aim":null,"origin":[10396,19225],"at":136533,"cast":83,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10397,19225]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_cinder_brew','flights',{"at":136733,"views":[[136532,0,0,0],[136533,1,1,0],[136733,1,1,0],[136932,1,1,0],[136933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="brewmaster_cinder_brew" && r.cast===83 && r.handle===640);
   const expected={"key":"brewmaster_cinder_brew","actor":1,"target":-1,"attack":false,"head":[10582.5971,19261.487426],"tail":[10396.047,19225.445],"cast":83,"handle":640,"from":136533,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:641}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_drunken_brawler','badges',{"at":136533,"views":[[136532,0,0,0],[136533,1,1,1],[141532,1,1,1],[141533,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_brewmaster_drunken_brawler_brewed_up");
   const status=statuses[1].find(s=>s.skill==="brewmaster_drunken_brawler" && s.kind==="modifier_brewmaster_drunken_brawler_brewed_up" && s.from===136.533);
   assert.ok(status);
   const interval={"from":136.533,"end":141.533,"target":1,"expectedEnd":141.533,"kind":"modifier_brewmaster_drunken_brawler_brewed_up","skill":"brewmaster_drunken_brawler","mask":15,"flags":0,"removed":141.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_brewmaster_drunken_brawler_brewed_up","skill":"brewmaster_drunken_brawler","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_drunken_brawler','casts',{"at":97000,"views":[[96999,0,0,0],[97000,1,1,1],[97759,1,1,1],[97760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="brewmaster_drunken_brawler" && r.cast===47 && r.actor===1);
   const expected={"key":"brewmaster_drunken_brawler","item":false,"actor":1,"point":[10138,19141],"aim":null,"origin":[10138,19141],"at":97000,"cast":47,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10139,19141]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_earth_hurl_boulder','flights',{"at":507083,"views":[[506932,0,0,0],[506933,1,1,0],[507083,1,1,0],[507232,0,0,0],[507233,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="brewmaster_earth_hurl_boulder" && r.cast===449 && r.handle===1073745307);
   const expected={"key":"brewmaster_earth_hurl_boulder","actor":-1,"target":5,"attack":false,"head":[11649.067669172933,20831.375939849626],"tail":[11545,20772],"cast":449,"handle":1073745307,"from":506933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073745308}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_earth_hurl_boulder','hits',{"at":507100,"views":[[507099,0,0,0],[507100,1,0,0],[507459,1,0,0],[507460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="brewmaster_earth_hurl_boulder" && r.at===507100 && r.actor===-1 && r.target===5);
   const expected={"key":"brewmaster_earth_hurl_boulder","actor":-1,"at":507100,"target":5,"point":[11753,20891],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11754,20891]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_fire_permanent_immolation','badges',{"at":506667,"views":[[506666,0,0,0],[506667,1,0,0],[508099,0,0,0],[508100,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_brewmaster_fire_permanent_immolation");
   const status=statuses[5].find(s=>s.skill==="brewmaster_fire_permanent_immolation" && s.kind==="modifier_brewmaster_fire_permanent_immolation" && s.from===506.667 && s.auraSerial===13923);
   assert.ok(status);
   const interval={"from":506.667,"end":508.1,"target":5,"expectedEnd":507.167,"kind":"modifier_brewmaster_fire_permanent_immolation","skill":"brewmaster_fire_permanent_immolation","mask":15,"flags":8,"removed":508.1,"auraSerial":13923};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_brewmaster_fire_permanent_immolation","skill":"brewmaster_fire_permanent_immolation","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_fire_permanent_immolation','hits',{"at":507167,"views":[[507166,0,0,0],[507167,1,0,0],[507526,1,0,0],[507527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="brewmaster_fire_permanent_immolation" && r.at===507167 && r.actor===-1 && r.target===5);
   const expected={"key":"brewmaster_fire_permanent_immolation","actor":-1,"at":507167,"target":5,"point":[11753,20891],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11754,20891]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_fire_pull','hits',{"at":510867,"views":[[510866,0,0,0],[510867,1,0,0],[511226,1,0,0],[511227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="brewmaster_fire_pull" && r.at===510867 && r.actor===-1 && r.target===7);
   const expected={"key":"brewmaster_fire_pull","actor":-1,"at":510867,"target":7,"point":[11501,21599],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11502,21599]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_primal_split','casts',{"at":505000,"views":[[504999,0,0,0],[505000,1,1,1],[505599,1,1,1],[505600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="brewmaster_primal_split" && r.cast===446 && r.actor===1);
   const expected={"key":"brewmaster_primal_split","item":false,"actor":1,"point":[11200,20540],"aim":null,"origin":[11200,20540],"at":505000,"cast":446,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11201,20540]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_thunder_clap','areas',{"at":166067,"views":[[166066,0,0,0],[166067,1,1,1],[166341,1,1,1],[166342,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="brewmaster_thunder_clap" && r.cast===114 && r.owner===8930670);
   const expected={"key":"brewmaster_thunder_clap","actor":1,"cast":114,"owner":8930670,"point":[10129.693,20032.75],"radius":400,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_thunder_clap','casts',{"at":166067,"views":[[166066,0,0,0],[166067,1,1,1],[166826,1,1,1],[166827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="brewmaster_thunder_clap" && r.cast===114 && r.actor===1);
   const expected={"key":"brewmaster_thunder_clap","item":false,"actor":1,"point":[10130,20033],"aim":null,"origin":[10130,20033],"at":166067,"cast":114,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10131,20033]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['brewmaster_thunder_clap','hits',{"at":166067,"views":[[166066,0,0,0],[166067,1,1,1],[166396,1,1,1],[166397,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="brewmaster_thunder_clap" && r.at===166067 && r.actor===1 && r.target===7);
   const expected={"key":"brewmaster_thunder_clap","actor":1,"target":7,"handle":11321667,"point":[9980,20340],"at":166067,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9981,20340]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
