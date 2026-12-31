// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189909':[
  ['winter_wyvern_splinter_blast','flights',{"at":40050,"views":[[39932,0,0,0],[39933,0,0,0],[40050,1,1,0],[40166,0,0,0],[40167,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="winter_wyvern_splinter_blast" && r.cast===23 && r.handle===1073741949);
   const expected={"key":"winter_wyvern_splinter_blast","actor":4,"target":-1,"from":39933,"origin":[15767,16086],"head":[15927.6263,16103.0563],"tail":[15767,16086],"cast":23,"handle":1073741949,"targetHandle":10715953,"attack":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741950}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['winter_wyvern_splinter_blast','hits',{"at":69100,"views":[[69099,0,0,0],[69100,1,1,1],[69459,1,1,1],[69460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="winter_wyvern_splinter_blast" && r.at===69100 && r.actor===4 && r.target===8);
   const expected={"key":"winter_wyvern_splinter_blast","actor":4,"at":69100,"target":8,"point":[16525,16558],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16526,16558]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249995':[
  ['winter_wyvern_winters_curse','badges',{"at":1149300,"views":[[1149299,0,0,0],[1149300,1,1,1],[1152832,1,1,1],[1152833,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_winter_wyvern_winters_curse");
   const status=statuses[6].find(s=>s.skill==="winter_wyvern_winters_curse" && s.kind==="modifier_winter_wyvern_winters_curse" && s.from===1149.3 && s.auraSerial===33853);
   assert.ok(status);
   const interval={"from":1149.3,"end":1152.833,"target":6,"expectedEnd":1149.35,"kind":"modifier_winter_wyvern_winters_curse","skill":"winter_wyvern_winters_curse","mask":15,"flags":8,"removed":1152.833,"auraSerial":33853};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_winter_wyvern_winters_curse","skill":"winter_wyvern_winters_curse","rank":0,"benefit":false};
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
