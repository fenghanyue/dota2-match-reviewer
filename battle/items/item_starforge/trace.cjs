// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189874':[
  ['item_starforge','casts',{"at":1910233,"views":[[1910232,0,0,0],[1910233,1,1,0],[1911682,1,1,0],[1911683,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_starforge" && r.cast===1505 && r.actor===3);
   const expected={"key":"item_starforge","item":true,"actor":3,"point":[9056,15051],"aim":null,"origin":[9056,15051],"at":1910233,"cast":1505,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9057,15051]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_starforge','hits',{"at":1912334,"views":[[1912333,0,0,0],[1912334,1,1,0],[1912693,1,1,0],[1912694,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_starforge" && r.at===1912334 && r.actor===3 && r.target===6);
   const expected={"key":"item_starforge","actor":3,"at":1912334,"target":6,"point":[9315,15018],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9316,15018]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['item_starforge','areas',{"at":3837367,"views":[[3837366,0,0,0],[3837367,1,1,0],[3838333,1,1,0],[3838334,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_starforge" && r.cast===10261 && r.owner===0);
   const expected={"key":"item_starforge","actor":1,"cast":10261,"owner":0,"point":[12317.9375,13100.271],"radius":460,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":0,"from":3837367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:461}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_starforge','badges',{"at":3880700,"views":[[3880699,0,0,0],[3880700,1,1,1],[3882533,1,0,1],[3882534,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_starforge_frostfire_burn");
   const status=statuses[5].find(s=>s.skill==="item_starforge" && s.kind==="modifier_item_starforge_frostfire_burn" && s.from===3880.7);
   assert.ok(status);
   const interval={"from":3880.7,"end":3882.534,"target":5,"expectedEnd":3884.1499998,"kind":"modifier_item_starforge_frostfire_burn","skill":"item_starforge","mask":15,"flags":0,"removed":3882.534};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_starforge_frostfire_burn","skill":"item_starforge","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_starforge','channels',{"at":3837850,"views":[[3837366,0,0,0],[3837367,1,1,1],[3837850,1,1,1],[3838333,1,1,1],[3838334,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="item_starforge" && r.cast===10261);
   const expected={"key":"item_starforge","actor":1,"cast":10261,"dest":null,"elapsed":483,"normal":2000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:484}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
