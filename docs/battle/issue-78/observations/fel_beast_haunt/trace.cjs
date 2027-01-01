// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169799983':[
  ['fel_beast_haunt','badges',{"at":947233,"views":[[947232,0,0,0],[947233,1,0,0],[950232,1,0,0],[950233,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_fel_beast_haunt");
   const status=statuses[0].find(s=>s.skill==="fel_beast_haunt" && s.kind==="modifier_fel_beast_haunt" && s.from===947.233);
   assert.ok(status);
   const interval={"from":947.233,"end":950.233,"target":0,"expectedEnd":950.233,"kind":"modifier_fel_beast_haunt","skill":"fel_beast_haunt","mask":15,"flags":4,"removed":950.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_fel_beast_haunt","skill":"fel_beast_haunt","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['fel_beast_haunt','casts',{"at":947033,"views":[[947032,0,0,0],[947033,1,0,0],[947792,1,0,0],[947793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="fel_beast_haunt" && r.cast===732 && r.actor===-1);
   const expected={"key":"fel_beast_haunt","item":false,"actor":-1,"point":[12799,22087],"aim":[12692,22099],"origin":[12799,22087],"at":947033,"cast":732,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12800,22087]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['fel_beast_haunt','flights',{"at":947183,"views":[[947066,0,0,0],[947067,1,0,0],[947183,1,0,0],[947299,1,0,0],[947300,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="fel_beast_haunt" && r.cast===732 && r.handle===1073748714);
   const expected={"key":"fel_beast_haunt","actor":-1,"target":0,"attack":false,"head":[12741.436090225563,22093.105263157893],"tail":[12799,22087],"cast":732,"handle":1073748714,"from":947067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073748715}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
