// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['drow_ranger_glacier','areas',{"at":2269567,"views":[[2269566,0,0,0],[2269567,1,1,1],[2277566,1,1,1],[2277567,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="drow_ranger_glacier" && r.cast===7688 && r.owner===14043312);
   const expected={"key":"drow_ranger_glacier","actor":1,"cast":7688,"owner":14043312,"point":[18266.438,16558.25],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":8000,"from":2269567};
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
