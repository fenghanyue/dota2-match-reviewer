// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['item_flask','casts',{"at":619767,"views":[[619766,0,0,0],[619767,1,0,1],[621216,1,0,1],[621217,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_flask" && r.cast===479 && r.actor===6);
   const expected={"key":"item_flask","item":true,"actor":6,"point":[22753,15941],"aim":null,"origin":[22753,15941],"at":619767,"cast":479,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22754,15941]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_flask','badges',{"at":814432,"views":[[801432,0,0,0],[801433,0,0,0],[814432,1,1,0],[814433,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_flask_healing");
   const status=statuses[2].find(s=>s.skill==="item_flask" && s.kind==="modifier_flask_healing" && s.from===801.433);
   assert.ok(status);
   const interval={"from":801.433,"end":814.433,"target":2,"expectedEnd":814.433,"kind":"modifier_flask_healing","skill":"item_flask","mask":5,"flags":0,"removed":814.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_flask_healing","skill":"item_flask","rank":5,"benefit":true};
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
