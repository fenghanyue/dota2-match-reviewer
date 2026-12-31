// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['spirit_breaker_bull_rush','innates',{"at":13133,"views":[[13132,1,1,0],[13133,1,1,0],[15132,1,1,0],[15133,1,1,0]],"slot":1},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(1,ms/1000,side).filter(r=>r.key==="spirit_breaker_bull_rush");
   const expected={"key":"spirit_breaker_bull_rush"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":278,"at":13.133,"count":8};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spirit_breaker_bulldoze','badges',{"at":293633,"views":[[293632,0,0,0],[293633,1,1,1],[295132,1,1,1],[295133,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_spirit_breaker_bulldoze");
   const status=statuses[1].find(s=>s.skill==="spirit_breaker_bulldoze" && s.kind==="modifier_spirit_breaker_bulldoze" && s.from===293.633);
   assert.ok(status);
   const interval={"from":293.633,"end":295.133,"target":1,"expectedEnd":300.633,"kind":"modifier_spirit_breaker_bulldoze","skill":"spirit_breaker_bulldoze","mask":15,"flags":0,"removed":295.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_spirit_breaker_bulldoze","skill":"spirit_breaker_bulldoze","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spirit_breaker_charge_of_darkness','badges',{"at":4333,"views":[[4332,0,0,0],[4333,1,1,0],[13166,1,1,0],[13167,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_spirit_breaker_charge_of_darkness_target");
   const status=statuses[1].find(s=>s.skill==="spirit_breaker_charge_of_darkness" && s.kind==="modifier_spirit_breaker_charge_of_darkness_target" && s.from===4.333);
   assert.ok(status);
   const interval={"from":4.333,"end":13.167,"target":1,"expectedEnd":null,"kind":"modifier_spirit_breaker_charge_of_darkness_target","skill":"spirit_breaker_charge_of_darkness","mask":5,"flags":0,"removed":13.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_spirit_breaker_charge_of_darkness_target","skill":"spirit_breaker_charge_of_darkness","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spirit_breaker_charge_of_darkness','casts',{"at":4333,"views":[[4332,0,0,0],[4333,1,1,0],[5092,1,1,0],[5093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="spirit_breaker_charge_of_darkness" && r.cast===1 && r.actor===1);
   const expected={"key":"spirit_breaker_charge_of_darkness","item":false,"actor":1,"point":[14661,16917],"aim":null,"origin":[14661,16917],"at":4333,"cast":1,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14662,16917]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spirit_breaker_greater_bash','hits',{"at":127167,"views":[[127166,0,0,0],[127167,1,1,1],[127526,1,1,1],[127527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="spirit_breaker_greater_bash" && r.at===127167 && r.actor===1 && r.target===6);
   const expected={"key":"spirit_breaker_greater_bash","actor":1,"at":127167,"target":6,"point":[10438,21469],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10439,21469]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spirit_breaker_nether_strike','casts',{"at":480267,"views":[[480266,0,0,0],[480267,1,1,1],[481026,1,1,1],[481027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="spirit_breaker_nether_strike" && r.cast===473 && r.actor===1);
   const expected={"key":"spirit_breaker_nether_strike","item":false,"actor":1,"point":[11824,21690],"aim":[11733,21648],"origin":[11824,21690],"at":480267,"cast":473,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11825,21690]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['spirit_breaker_nether_strike','badges',{"at":3039267,"views":[[3039266,0,0,0],[3039267,1,1,1],[3039299,1,1,1],[3039300,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_spirit_breaker_greater_bash_break");
   const status=statuses[1].find(s=>s.skill==="spirit_breaker_nether_strike" && s.kind==="modifier_spirit_breaker_greater_bash_break" && s.from===3039.267);
   assert.ok(status);
   const interval={"from":3039.267,"end":3039.3,"target":1,"expectedEnd":null,"kind":"modifier_spirit_breaker_greater_bash_break","skill":"spirit_breaker_nether_strike","mask":15,"flags":0,"removed":3039.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_spirit_breaker_greater_bash_break","skill":"spirit_breaker_nether_strike","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['spirit_breaker_planar_pocket','casts',{"at":3169067,"views":[[3169066,0,0,0],[3169067,1,1,1],[3169826,1,1,1],[3169827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="spirit_breaker_planar_pocket" && r.cast===2953 && r.actor===7);
   const expected={"key":"spirit_breaker_planar_pocket","item":false,"actor":7,"point":[20397,21069],"aim":[20581,21167],"origin":[20397,21069],"at":3169067,"cast":2953,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20398,21069]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165841397':[
  ['spirit_breaker_nether_strike','hits',{"at":1093767,"views":[[1093766,0,0,0],[1093767,1,1,1],[1094126,1,1,1],[1094127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="spirit_breaker_nether_strike" && r.at===1093767 && r.actor===8 && r.target===1);
   const expected={"key":"spirit_breaker_nether_strike","actor":8,"at":1093767,"target":1,"point":[17296,10124],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17297,10124]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
