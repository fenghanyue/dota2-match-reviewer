// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_polliwog_charm','badges',{"at":640599,"views":[[626599,0,0,0],[626600,0,0,0],[640599,1,1,0],[640600,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_item_polliwog_charm_buff");
   const status=statuses[2].find(s=>s.skill==="item_polliwog_charm" && s.kind==="modifier_item_polliwog_charm_buff" && s.from===626.6);
   assert.ok(status);
   const interval={"from":626.6,"end":640.6,"target":2,"expectedEnd":640.6,"kind":"modifier_item_polliwog_charm_buff","skill":"item_polliwog_charm","mask":5,"flags":0,"removed":640.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_polliwog_charm_buff","skill":"item_polliwog_charm","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_polliwog_charm','casts',{"at":626600,"views":[[626599,0,0,0],[626600,1,1,0],[628049,1,1,0],[628050,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_polliwog_charm" && r.cast===721 && r.actor===2);
   const expected={"key":"item_polliwog_charm","item":true,"actor":2,"point":[22073,11030],"aim":null,"origin":[22073,11030],"at":626600,"cast":721,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22074,11030]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['item_polliwog_charm','areas',{"at":508267,"views":[[508266,0,0,0],[508267,1,1,0],[546066,1,1,0],[546067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_polliwog_charm" && r.cast===291 && r.owner===6703049);
   const expected={"key":"item_polliwog_charm","actor":0,"cast":291,"owner":6703049,"point":[14411,11582.281],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":14000,"from":508267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
