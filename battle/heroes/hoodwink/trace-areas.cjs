// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['hoodwink_acorn_shot','areas',{"at":498933,"views":[[498932,0,0,0],[498933,1,1,1],[518466,1,1,1],[518467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="hoodwink_acorn_shot" && r.cast===553 && r.owner===4950466);
   const expected={"key":"hoodwink_acorn_shot","actor":1,"cast":553,"owner":4950466,"point":[21543.562,10370.625],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":19500,"from":498933};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['hoodwink_bushwhack','areas',{"at":134733,"views":[[134732,0,0,0],[134733,1,1,0],[135007,1,1,0],[135008,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="hoodwink_bushwhack" && r.cast===94 && r.owner===0);
   const expected={"key":"hoodwink_bushwhack","actor":1,"cast":94,"owner":0,"point":[21327.453,11280.441],"radius":275,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:276}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
