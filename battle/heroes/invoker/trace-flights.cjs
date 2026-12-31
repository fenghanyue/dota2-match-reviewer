// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['invoker_chaos_meteor','flights',{"at":376433,"views":[[375666,0,0,0],[375667,1,1,0],[376433,1,1,0],[377199,1,1,0],[377200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="invoker_chaos_meteor" && r.cast===331 && r.handle===2503);
   const expected={"key":"invoker_chaos_meteor","actor":0,"target":-1,"attack":false,"head":[17483.1684251,17228.19174382],"tail":[17427.0828611,17183.04299902],"cast":331,"handle":2503,"from":375667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:2504}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_deafening_blast','flights',{"at":1038966,"views":[[1038532,0,0,0],[1038533,1,1,0],[1038966,1,1,0],[1039399,1,1,0],[1039400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="invoker_deafening_blast" && r.cast===1407 && r.handle===6666);
   const expected={"key":"invoker_deafening_blast","actor":0,"target":-1,"attack":false,"head":[17708.22347615,19697.54038502],"tail":[17482.12270415,19561.25231942],"cone":[17300.3,19451.654,175,198.81499930361662],"cast":1407,"handle":6666,"from":1038533,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:6667}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_tornado','flights',{"at":816700,"views":[[815799,0,0,0],[815800,1,0,0],[816700,1,0,0],[817599,1,0,0],[817600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="invoker_tornado" && r.cast===1048 && r.handle===5295);
   const expected={"key":"invoker_tornado","actor":0,"target":-1,"attack":false,"head":[19567.608229999998,18534.85148],"tail":[19514.943902,18300.700952],"cast":1048,"handle":5295,"from":815800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:5296}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
