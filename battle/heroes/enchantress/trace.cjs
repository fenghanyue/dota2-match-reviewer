// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166159915':[
  ['enchantress_impetus','actions',{"at":84867,"views":[[84866,0,0,0],[84867,1,1,0],[85626,1,1,0],[85627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="enchantress_impetus" && r.at===84867);
   const expected={"key":"enchantress_impetus","actor":4,"point":[21939,10992],"at":84867,"type":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:84868}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enchantress_natures_attendants','badges',{"at":92033,"views":[[92032,0,0,0],[92033,1,1,1],[99532,1,1,1],[99533,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_enchantress_natures_attendants");
   const status=statuses[4].find(s=>s.skill==="enchantress_natures_attendants" && s.kind==="modifier_enchantress_natures_attendants" && s.from===92.033);
   assert.ok(status);
   const interval={"from":92.033,"end":99.533,"target":4,"expectedEnd":99.533,"kind":"modifier_enchantress_natures_attendants","skill":"enchantress_natures_attendants","mask":15,"flags":0,"removed":99.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_enchantress_natures_attendants","skill":"enchantress_natures_attendants","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enchantress_untouchable','badges',{"at":807700,"views":[[807699,0,0,0],[807700,1,1,1],[808232,1,1,1],[808233,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_enchantress_untouchable_slow");
   const status=statuses[5].find(s=>s.skill==="enchantress_untouchable" && s.kind==="modifier_enchantress_untouchable_slow" && s.from===807.7);
   assert.ok(status);
   const interval={"from":807.7,"end":808.233,"target":5,"expectedEnd":null,"kind":"modifier_enchantress_untouchable_slow","skill":"enchantress_untouchable","mask":15,"flags":0,"removed":808.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_enchantress_untouchable_slow","skill":"enchantress_untouchable","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enchantress_enchant','casts',{"at":1035100,"views":[[1035099,0,0,0],[1035100,1,1,1],[1035859,1,1,1],[1035860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enchantress_enchant" && r.cast===824 && r.actor===4);
   const expected={"key":"enchantress_enchant","item":false,"actor":4,"point":[14534,15142],"aim":[13852,15374],"origin":[14534,15142],"at":1035100,"cast":824,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14535,15142]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enchantress_impetus','hits',{"at":31567,"views":[[31566,0,0,0],[31567,1,1,1],[31926,1,1,1],[31927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="enchantress_impetus" && r.at===31567 && r.actor===4 && r.target===7);
   const expected={"key":"enchantress_impetus","actor":4,"at":31567,"target":7,"point":[22631,11046],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22632,11046]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['enchantress_bunny_hop','moves',{"at":2816234,"views":[[2815833,0,0,0],[2815834,1,1,0],[2816233,1,1,0],[2816234,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="enchantress_bunny_hop" && r.cast===2180 && r.actor===2);
   const expected={"key":"enchantress_bunny_hop","cast":2180,"actor":2,"handle":11044217,"origin":[15551,20138],"dest":[15521,19685],"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15552,20138]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enchantress_bunny_hop','casts',{"at":2815834,"views":[[2815833,0,0,0],[2815834,1,1,0],[2816593,1,1,0],[2816594,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enchantress_bunny_hop" && r.cast===2180 && r.actor===2);
   const expected={"key":"enchantress_bunny_hop","item":false,"actor":2,"point":[15553,20096],"aim":null,"origin":[15553,20096],"at":2815834,"cast":2180,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15554,20096]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enchantress_little_friends','casts',{"at":982400,"views":[[982399,0,0,0],[982400,1,1,1],[983159,1,1,1],[983160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enchantress_little_friends" && r.cast===655 && r.actor===2);
   const expected={"key":"enchantress_little_friends","item":false,"actor":2,"point":[21065,11495],"aim":[21659,11986],"origin":[21065,11495],"at":982400,"cast":655,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21066,11495]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enchantress_little_friends','hits',{"at":1014600,"views":[[1014599,0,0,0],[1014600,1,1,1],[1014959,1,1,1],[1014960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="enchantress_little_friends" && r.at===1014600 && r.actor===2 && r.target===8);
   const expected={"key":"enchantress_little_friends","actor":2,"at":1014600,"target":8,"point":[16816,12437],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16817,12437]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
