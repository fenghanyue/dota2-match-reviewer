// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['giant_wolf_intimidate','badges',{"at":2098867,"views":[[2098866,0,0,0],[2098867,1,0,0],[2102866,1,0,0],[2102867,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_giant_wolf_intimidate");
   const status=statuses[1].find(s=>s.skill==="giant_wolf_intimidate" && s.kind==="modifier_giant_wolf_intimidate" && s.from===2098.867);
   assert.ok(status);
   const interval={"from":2098.867,"end":2102.867,"target":1,"expectedEnd":2102.867,"kind":"modifier_giant_wolf_intimidate","skill":"giant_wolf_intimidate","mask":5,"flags":0,"removed":2102.867};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_giant_wolf_intimidate","skill":"giant_wolf_intimidate","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165199984':[
  ['giant_wolf_intimidate','casts',{"at":835267,"views":[[835266,0,0,0],[835267,1,1,1],[836026,1,1,1],[836027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="giant_wolf_intimidate" && r.cast===694 && r.actor===4);
   const expected={"key":"giant_wolf_intimidate","item":false,"actor":4,"point":[13446,16181],"aim":null,"origin":[13446,16181],"at":835267,"cast":694,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13447,16181]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
