// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169723650':[
  ['largo_frogstomp','areas',{"at":119667,"views":[[119666,0,0,0],[119667,1,1,1],[123266,1,1,1],[123267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="largo_frogstomp" && r.cast===58 && r.owner===12896423);
   const expected={"key":"largo_frogstomp","actor":7,"cast":58,"owner":12896423,"point":[22595.969,12016.875],"radius":350,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":119667};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
