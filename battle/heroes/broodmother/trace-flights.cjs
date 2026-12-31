// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['broodmother_spawn_spiderlings','flights',{"at":629683,"views":[[629599,0,0,0],[629600,1,0,0],[629683,1,0,0],[629766,1,0,0],[629767,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="broodmother_spawn_spiderlings" && r.cast===503 && r.handle===1073746248);
   const expected={"key":"broodmother_spawn_spiderlings","actor":8,"target":-1,"attack":false,"head":[16145.774436090225,16058],"tail":[16245,16058],"cast":503,"handle":1073746248,"from":629600,"targetHandle":6457596};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073746249}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
