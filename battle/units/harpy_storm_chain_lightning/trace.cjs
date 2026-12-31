// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166599965':[
  ['harpy_storm_chain_lightning','hits',{"at":683500,"views":[[683499,0,0,0],[683500,1,0,0],[683859,1,0,0],[683860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="harpy_storm_chain_lightning" && r.at===683500 && r.actor===-1 && r.target===1);
   const expected={"key":"harpy_storm_chain_lightning","actor":-1,"at":683500,"target":1,"point":[12356,21237],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[12357,21237]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
