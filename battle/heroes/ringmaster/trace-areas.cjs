// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_tame_the_beasts','areas',{"at":108933,"views":[[108932,0,0,0],[108933,1,1,0],[109207,1,1,0],[109208,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ringmaster_tame_the_beasts" && r.cast===46 && r.owner===0);
   const expected={"key":"ringmaster_tame_the_beasts","actor":3,"cast":46,"owner":0,"point":[22958.135,12759.102],"radius":200,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:201}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_wheel','areas',{"at":522800,"views":[[522799,1,1,0],[522800,1,1,0],[523074,1,1,0],[523075,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ringmaster_wheel" && r.cast===398 && r.owner===755842);
   const expected={"key":"ringmaster_wheel","actor":3,"cast":398,"owner":755842,"point":[22876.217,12265.057],"radius":500,"impact":true,"phase":0,"from":522800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:501}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['ringmaster_spotlight','areas',{"at":2437300,"views":[[2437299,0,0,0],[2437300,1,1,0],[2445666,1,1,0],[2445667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ringmaster_spotlight" && r.cast===2601 && r.owner===8930855);
   const expected={"key":"ringmaster_spotlight","actor":3,"cast":2601,"owner":8930855,"point":[22563.25,17879.188],"radius":725,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"remaining":8337,"phase":0,"normal":8337,"from":2437300};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:726}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
