// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['drow_ranger_frost_arrows','actions',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="drow_ranger_frost_arrows" && r.at===1117567);
   const expected={"key":"drow_ranger_frost_arrows","actor":1,"point":[21647,11803],"at":1117567,"type":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(1117567);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:1117568}),assert.AssertionError);
   const views=[[1117566,0,0,0],[1117567,1,1,0],[1118326,1,1,0],[1118327,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_frost_arrows','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_drow_ranger_frost_arrows_slow");
   const status=statuses[5].find(s=>s.skill==="drow_ranger_frost_arrows" && s.kind==="modifier_drow_ranger_frost_arrows_slow" && s.from===522.367);
   assert.ok(status);
   const interval={"from":522.367,"end":523.867,"target":5,"expectedEnd":523.867,"kind":"modifier_drow_ranger_frost_arrows_slow","skill":"drow_ranger_frost_arrows","mask":15,"flags":0,"removed":524.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_frost_arrows_slow","skill":"drow_ranger_frost_arrows","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(522367);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[522366,0,0,0],[522367,1,1,1],[523866,1,1,1],[523867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_glacier','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="drow_ranger_glacier" && r.cast===7688 && r.owner===14043312);
   const expected={"key":"drow_ranger_glacier","actor":1,"cast":7688,"owner":14043312,"point":[18266.438,16558.25],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":8000,"from":2269567};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(2269567);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[2269566,0,0,0],[2269567,1,1,1],[2277566,1,1,1],[2277567,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_multishot','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_drow_ranger_multishot");
   const status=statuses[1].find(s=>s.skill==="drow_ranger_multishot" && s.kind==="modifier_drow_ranger_multishot" && s.from===203.5);
   assert.ok(status);
   const interval={"from":203.5,"end":204.8,"target":1,"expectedEnd":205.25,"kind":"modifier_drow_ranger_multishot","skill":"drow_ranger_multishot","mask":15,"flags":0,"removed":204.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_multishot","skill":"drow_ranger_multishot","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(203500);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[203499,0,0,0],[203500,1,1,1],[204799,1,1,1],[204800,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_multishot','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="drow_ranger_multishot" && r.cast===493);
   const expected={"key":"drow_ranger_multishot","actor":1,"cast":493,"dest":null,"elapsed":650,"normal":1750};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(204150);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:651}),assert.AssertionError);
   const views=[[203499,0,0,0],[203500,1,1,1],[204150,1,1,1],[204799,1,1,1],[204800,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_multishot','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="drow_ranger_multishot" && r.cast===493 && r.handle===1361);
   const expected={"key":"drow_ranger_multishot","actor":1,"target":-1,"attack":false,"head":[22733.34282479,13573.2997735],"tail":[22627.988,13289.3125],"cone":[22627.988,13289.3125,90,90],"cast":493,"handle":1361,"from":203633,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(203866);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1362}),assert.AssertionError);
   const views=[[203632,0,0,0],[203633,1,0,0],[203866,1,0,0],[204099,1,0,0],[204100,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_trueshot','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_drow_ranger_marksmanship_aura_bonus");
   const status=statuses[0].find(s=>s.skill==="drow_ranger_trueshot" && s.kind==="modifier_drow_ranger_marksmanship_aura_bonus" && s.from===11.033 && s.auraSerial===914);
   assert.ok(status);
   const interval={"from":11.033,"end":12.667,"target":0,"expectedEnd":11.533,"kind":"modifier_drow_ranger_marksmanship_aura_bonus","skill":"drow_ranger_trueshot","mask":5,"flags":8,"removed":12.667,"auraSerial":914};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_marksmanship_aura_bonus","skill":"drow_ranger_trueshot","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(11033);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[11032,0,0,0],[11033,1,1,0],[12666,1,1,0],[12667,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_trueshot','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="drow_ranger_trueshot");
   const expected={"key":"drow_ranger_trueshot"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(73733);
   assert.ok(innate);
   verify(innate);
   const first={"serial":274,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[73732,1,1,0],[73733,1,1,0],[151399,1,1,0],[151400,1,1,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_wave_of_silence','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_drow_ranger_wave_of_silence_buff");
   const status=statuses[1].find(s=>s.skill==="drow_ranger_wave_of_silence" && s.kind==="modifier_drow_ranger_wave_of_silence_buff" && s.from===675.267);
   assert.ok(status);
   const interval={"from":675.267,"end":676.2,"target":1,"expectedEnd":678.267,"kind":"modifier_drow_ranger_wave_of_silence_buff","skill":"drow_ranger_wave_of_silence","mask":15,"flags":0,"removed":676.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_drow_ranger_wave_of_silence_buff","skill":"drow_ranger_wave_of_silence","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(675267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[675266,0,0,0],[675267,1,1,1],[676199,1,1,1],[676200,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_wave_of_silence','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="drow_ranger_wave_of_silence" && r.cast===1925 && r.handle===4995);
   const expected={"key":"drow_ranger_wave_of_silence","actor":1,"target":-1,"attack":false,"head":[22806.755512,12963.871319999998],"tail":[22898.45,12574.523],"cone":[22898.45,12574.523,250,250],"cast":1925,"handle":4995,"from":675300,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(675500);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:4996}),assert.AssertionError);
   const views=[[675299,0,0,0],[675300,1,0,0],[675500,1,0,0],[675699,1,0,0],[675700,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_glacier','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="drow_ranger_glacier" && r.cast===7688 && r.actor===1);
   const expected={"key":"drow_ranger_glacier","item":false,"actor":1,"point":[18344,16409],"aim":null,"origin":[18344,16409],"at":2269567,"cast":7688,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(2269567);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18345,16409]}),assert.AssertionError);
   const views=[[2269566,0,0,0],[2269567,1,1,1],[2270326,1,1,1],[2270327,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_multishot','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="drow_ranger_multishot" && r.cast===493 && r.actor===1);
   const expected={"key":"drow_ranger_multishot","item":false,"actor":1,"point":[22628,13289],"aim":null,"origin":[22628,13289],"at":203500,"cast":493,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(203500);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22629,13289]}),assert.AssertionError);
   const views=[[203499,0,0,0],[203500,1,1,1],[204259,1,1,1],[204260,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_multishot','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="drow_ranger_multishot" && r.at===204100 && r.actor===1 && r.target===6);
   const expected={"key":"drow_ranger_multishot","actor":1,"at":204100,"target":6,"point":[22804,14001],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(204100);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22805,14001]}),assert.AssertionError);
   const views=[[204099,0,0,0],[204100,1,1,1],[204459,1,1,1],[204460,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['drow_ranger_wave_of_silence','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="drow_ranger_wave_of_silence" && r.cast===1925 && r.actor===1);
   const expected={"key":"drow_ranger_wave_of_silence","item":false,"actor":1,"point":[22898,12575],"aim":null,"origin":[22898,12575],"at":675267,"cast":1925,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(675267);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22899,12575]}),assert.AssertionError);
   const views=[[675266,0,0,0],[675267,1,1,1],[676026,1,1,1],[676027,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['drow_ranger_frost_arrows','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="drow_ranger_frost_arrows" && r.cast===-1 && r.handle===1073757929);
   const expected={"key":"drow_ranger_frost_arrows","actor":-1,"target":-1,"attack":false,"head":[15462.134328358208,8632.910447761195],"tail":[15389,8615],"cast":-1,"handle":1073757929,"from":2146100,"targetHandle":6195571};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(2146150);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073757930}),assert.AssertionError);
   const views=[[2146099,0,0,0],[2146100,1,0,0],[2146150,1,0,0],[2146199,1,0,0],[2146200,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
