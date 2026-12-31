// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['frogmen_tendrils_of_the_deep','hits',{"at":939567,"views":[[939566,0,0,0],[939567,1,0,0],[939926,1,0,0],[939927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="frogmen_tendrils_of_the_deep" && r.at===939567 && r.actor===-1 && r.target===6);
   const expected={"key":"frogmen_tendrils_of_the_deep","actor":-1,"at":939567,"target":6,"point":[15449,21077],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15450,21077]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
