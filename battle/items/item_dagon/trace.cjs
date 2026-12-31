// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['item_dagon','casts',{"at":1028533,"views":[[1028532,0,0,0],[1028533,1,1,1],[1029982,1,1,1],[1029983,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_dagon" && r.cast===1172 && r.actor===4);
   const expected={"key":"item_dagon","item":true,"actor":4,"point":[15286,20810],"aim":[15492,21160],"origin":[15286,20810],"at":1028533,"cast":1172,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15287,20810]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_dagon','hits',{"at":1028533,"views":[[1028532,0,0,0],[1028533,1,1,1],[1028892,1,1,1],[1028893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="item_dagon" && r.at===1028533 && r.actor===4 && r.target===9);
   const expected={"key":"item_dagon","actor":4,"at":1028533,"target":9,"point":[15492,21160],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15493,21160]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166429977':[
  ['item_dagon','badges',{"at":1726433,"views":[[1726432,0,0,0],[1726433,1,1,1],[1726466,1,1,1],[1726467,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_dagon");
   const status=statuses[8].find(s=>s.skill==="item_dagon" && s.kind==="modifier_dagon" && s.from===1726.433);
   assert.ok(status);
   const interval={"from":1726.433,"end":1726.467,"target":8,"expectedEnd":null,"kind":"modifier_dagon","skill":"item_dagon","mask":15,"flags":0,"removed":1726.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dagon","skill":"item_dagon","rank":5,"benefit":null};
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
