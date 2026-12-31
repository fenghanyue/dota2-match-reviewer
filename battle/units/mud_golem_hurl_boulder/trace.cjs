// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['mud_golem_hurl_boulder','flights',{"at":852717,"views":[[852666,0,0,0],[852667,1,0,0],[852717,1,0,0],[852766,1,0,0],[852767,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="mud_golem_hurl_boulder" && r.cast===-1 && r.handle===1073747499);
   const expected={"key":"mud_golem_hurl_boulder","actor":-1,"target":-1,"attack":false,"head":[17586.848484848484,20494.696969696968],"tail":[17552,20475],"cast":-1,"handle":1073747499,"from":852667,"targetHandle":7323888};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073747500}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
