// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165249190':[
  ['riki_blink_strike','moves',{"at":106867,"views":[[106866,0,0,0],[106867,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="riki_blink_strike" && r.cast===85 && r.actor===2);
   const expected={"key":"riki_blink_strike","actor":2,"cast":85,"origin":[21642,11993],"dest":[21590,12448],"ended":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[21643,11993]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['riki_smoke_screen','areas',{"at":855433,"views":[[855432,0,0,0],[855433,1,1,1],[859899,1,1,1],[859900,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="riki_smoke_screen" && r.cast===1116 && r.owner===12912732);
   const expected={"key":"riki_smoke_screen","actor":2,"cast":1116,"owner":12912732,"point":[21507.531,12131.344],"from":855433,"radius":400,"remaining":4500};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['riki_smoke_screen','badges',{"at":855800,"views":[[855799,0,0,0],[855800,1,1,1],[857166,1,1,1],[857167,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_riki_smoke_screen");
   const status=statuses[5].find(s=>s.skill==="riki_smoke_screen" && s.kind==="modifier_riki_smoke_screen" && s.from===855.8 && s.auraSerial===26764);
   assert.ok(status);
   const interval={"from":855.8,"end":857.167,"target":5,"expectedEnd":855.8499999999999,"kind":"modifier_riki_smoke_screen","skill":"riki_smoke_screen","mask":15,"flags":12,"removed":857.167,"auraSerial":26764};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_riki_smoke_screen","skill":"riki_smoke_screen","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['riki_tricks_of_the_trade','areas',{"at":3333,"views":[[3332,0,0,0],[3333,1,1,1],[5332,1,1,1],[5333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="riki_tricks_of_the_trade" && r.cast===0 && r.owner===1115502);
   const expected={"key":"riki_tricks_of_the_trade","actor":2,"cast":0,"owner":1115502,"point":[17566.752,15376.8],"radius":425,"from":3333};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:426}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['riki_tricks_of_the_trade','channels',{"at":4333,"views":[[3332,0,0,0],[3333,1,1,1],[4333,1,1,1],[5332,1,1,1],[5333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="riki_tricks_of_the_trade" && r.cast===0);
   const expected={"key":"riki_tricks_of_the_trade","actor":2,"cast":0,"point":[17566.752,15376.8],"elapsed":1000,"normal":2000,"remaining":1000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1001}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['riki_tricks_of_the_trade','hits',{"at":3333,"views":[[3332,0,0,0],[3333,1,1,1],[3692,1,1,1],[3693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="riki_tricks_of_the_trade" && r.at===3333 && r.actor===2 && r.target===5);
   const expected={"key":"riki_tricks_of_the_trade","actor":2,"at":3333,"target":5,"point":[17633,15169],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17634,15169]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165841397':[
  ['riki_innate_backstab','hits',{"at":55067,"views":[[55066,0,0,0],[55067,1,1,1],[55426,1,1,1],[55427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="riki_innate_backstab" && r.at===55067 && r.actor===0 && r.target===9);
   const expected={"key":"riki_innate_backstab","actor":0,"at":55067,"target":9,"point":[16065,16017],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16066,16017]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
