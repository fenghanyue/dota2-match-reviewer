// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['item_dagon_3','casts',{"at":1187033,"views":[[1187032,0,0,0],[1187033,1,1,1],[1188482,1,1,1],[1188483,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_dagon_3" && r.cast===1407 && r.actor===4);
   const expected={"key":"item_dagon_3","item":true,"actor":4,"point":[16669.86567164179,17549.417910447763],"aim":[17408,17647],"origin":[16679,17555],"at":1187033,"cast":1407,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16680,17555]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_dagon_3','hits',{"at":1187033,"views":[[1187032,0,0,0],[1187033,1,1,1],[1187392,1,1,1],[1187393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_dagon_3" && r.at===1187033 && r.actor===4 && r.target===8);
   const expected={"key":"item_dagon_3","actor":4,"at":1187033,"target":8,"point":[17408,17647],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17409,17647]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166429977':[
  ['item_dagon_3','badges',{"at":2131333,"views":[[2131332,0,0,0],[2131333,1,1,1],[2131366,1,1,1],[2131367,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_dagon");
   const status=statuses[7].find(s=>s.skill==="item_dagon_3" && s.kind==="modifier_dagon" && s.from===2131.333);
   assert.ok(status);
   const interval={"from":2131.333,"end":2131.367,"target":7,"expectedEnd":null,"kind":"modifier_dagon","skill":"item_dagon_3","mask":15,"flags":0,"removed":2131.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dagon","skill":"item_dagon_3","rank":5,"benefit":null};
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
