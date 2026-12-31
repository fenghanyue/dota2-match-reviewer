// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['item_starforge','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_starforge" && r.cast===10261 && r.owner===0);
   const expected={"key":"item_starforge","actor":1,"cast":10261,"owner":0,"point":[12317.9375,13100.271],"radius":460,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":0,"from":3837367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(3837367);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:461}),assert.AssertionError);
   const views=[[3837366,0,0,0],[3837367,1,1,0],[3838333,1,1,0],[3838334,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_starforge','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_item_starforge_frostfire_burn");
   const status=statuses[5].find(s=>s.skill==="item_starforge" && s.kind==="modifier_item_starforge_frostfire_burn" && s.from===3880.7);
   assert.ok(status);
   const interval={"from":3880.7,"end":3882.534,"target":5,"expectedEnd":3884.1499998,"kind":"modifier_item_starforge_frostfire_burn","skill":"item_starforge","mask":15,"flags":0,"removed":3882.534};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_starforge_frostfire_burn","skill":"item_starforge","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(3880700);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[3880699,0,0,0],[3880700,1,1,1],[3882533,1,0,1],[3882534,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_starforge','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="item_starforge" && r.cast===10261);
   const expected={"key":"item_starforge","actor":1,"cast":10261,"dest":null,"elapsed":483,"normal":2000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(3837850);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:484}),assert.AssertionError);
   const views=[[3837366,0,0,0],[3837367,1,1,1],[3837850,1,1,1],[3838333,1,1,1],[3838334,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
