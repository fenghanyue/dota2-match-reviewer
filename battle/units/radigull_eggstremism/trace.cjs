// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['radigull_eggstremism','badges',{"at":1067433,"views":[[1067432,0,0,0],[1067433,1,0,0],[1069432,1,0,0],[1069433,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_radigull_eggstremism_slow");
   const status=statuses[4].find(s=>s.skill==="radigull_eggstremism" && s.kind==="modifier_radigull_eggstremism_slow" && s.from===1067.433);
   assert.ok(status);
   const interval={"from":1067.433,"end":1069.433,"target":4,"expectedEnd":1069.433,"kind":"modifier_radigull_eggstremism_slow","skill":"radigull_eggstremism","mask":5,"flags":4,"removed":1069.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_radigull_eggstremism_slow","skill":"radigull_eggstremism","rank":2,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165149911':[
  ['radigull_eggstremism','hits',{"at":1405100,"views":[[1405099,0,0,0],[1405100,1,0,0],[1405459,1,0,0],[1405460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="radigull_eggstremism" && r.at===1405100 && r.actor===-1 && r.target===1);
   const expected={"key":"radigull_eggstremism","actor":-1,"at":1405100,"target":1,"point":[14719,11788],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14720,11788]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
