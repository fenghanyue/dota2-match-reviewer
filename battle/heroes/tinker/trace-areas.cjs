// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['tinker_deploy_turrets','areas',{"at":697400,"views":[[697399,0,0,0],[697400,1,1,0],[697674,1,1,0],[697675,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tinker_deploy_turrets" && r.cast===897 && r.owner===0);
   const expected={"key":"tinker_deploy_turrets","actor":3,"cast":897,"owner":0,"point":[11359.116,19266.635],"radius":250,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tinker_march_of_the_machines','areas',{"at":55067,"views":[[55066,0,0,0],[55067,1,1,1],[61066,1,1,1],[61067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tinker_march_of_the_machines" && r.cast===19 && r.owner===13666060);
   const expected={"key":"tinker_march_of_the_machines","actor":3,"cast":19,"owner":13666060,"point":[16354.656,16029.094],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":6000,"from":55067};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
