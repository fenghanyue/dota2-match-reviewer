// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399881':[
  ['ringmaster_impalement','hits',{"at":2933,"views":[[2932,0,0,0],[2933,1,1,1],[3292,1,1,1],[3293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ringmaster_impalement" && r.at===2933 && r.actor===3 && r.target===6);
   const expected={"key":"ringmaster_impalement","actor":3,"at":2933,"target":6,"point":[17653,15934],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17654,15934]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ringmaster_tame_the_beasts','hits',{"at":108933,"views":[[108932,0,0,0],[108933,1,1,1],[109292,1,1,1],[109293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ringmaster_tame_the_beasts" && r.at===108933 && r.actor===3 && r.target===8);
   const expected={"key":"ringmaster_tame_the_beasts","actor":3,"at":108933,"target":8,"point":[22885,12715],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22886,12715]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['ringmaster_wheel','hits',{"at":683233,"views":[[683232,0,0,0],[683233,1,1,1],[683592,1,1,1],[683593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ringmaster_wheel" && r.at===683233 && r.actor===3 && r.target===5);
   const expected={"key":"ringmaster_wheel","actor":3,"at":683233,"target":5,"point":[15769,15883],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15770,15883]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
