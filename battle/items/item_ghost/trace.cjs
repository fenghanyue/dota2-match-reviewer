// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['item_ghost','casts',{"at":1448433,"views":[[1448432,0,0,0],[1448433,1,1,1],[1449882,1,0,0],[1449883,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_ghost" && r.cast===4587 && r.actor===4);
   const expected={"key":"item_ghost","item":true,"actor":4,"point":[14074,14078],"aim":null,"origin":[14074,14078],"at":1448433,"cast":4587,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14075,14078]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['item_ghost','badges',{"at":1966966,"views":[[1962966,0,0,0],[1962967,0,0,0],[1966966,1,1,1],[1966967,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ghost_state");
   const status=statuses[5].find(s=>s.skill==="item_ghost" && s.kind==="modifier_ghost_state" && s.from===1962.967);
   assert.ok(status);
   const interval={"from":1962.967,"end":1966.967,"target":5,"expectedEnd":1966.967,"kind":"modifier_ghost_state","skill":"item_ghost","mask":15,"flags":0,"removed":1966.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ghost_state","skill":"item_ghost","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
