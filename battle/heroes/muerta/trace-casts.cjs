// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['muerta_dead_shot','casts',{"at":56433,"views":[[56432,0,0,0],[56433,1,1,1],[57192,1,1,1],[57193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="muerta_dead_shot" && r.cast===33 && r.actor===7);
   const expected={"key":"muerta_dead_shot","item":false,"actor":7,"point":[10054,20998],"aim":null,"origin":[10054,20998],"at":56433,"cast":33,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10055,20998]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_gunslinger','casts',{"at":111467,"views":[[111466,0,0,0],[111467,1,0,1],[112226,1,0,1],[112227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="muerta_gunslinger" && r.cast===60 && r.actor===7);
   const expected={"key":"muerta_gunslinger","item":false,"actor":7,"point":[10820,21780],"aim":null,"origin":[10820,21780],"at":111467,"cast":60,"toggle":16,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10821,21780]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_the_calling','casts',{"at":657833,"views":[[657832,0,0,0],[657833,1,1,1],[658592,1,1,1],[658593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="muerta_the_calling" && r.cast===604 && r.actor===7);
   const expected={"key":"muerta_the_calling","item":false,"actor":7,"point":[9865,19355],"aim":null,"origin":[9865,19355],"at":657833,"cast":604,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9866,19355]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['muerta_spectral_slug','casts',{"at":2033533,"views":[[2033532,0,0,0],[2033533,1,1,1],[2034292,1,1,1],[2034293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="muerta_spectral_slug" && r.cast===1609 && r.actor===6);
   const expected={"key":"muerta_spectral_slug","item":false,"actor":6,"point":[11668,14921],"aim":[12095,14864],"origin":[11668,14921],"at":2033533,"cast":1609,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11669,14921]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
