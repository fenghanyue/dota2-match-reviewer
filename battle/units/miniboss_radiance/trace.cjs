// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['miniboss_radiance','hits',{"at":3743800,"views":[[3743799,0,0,0],[3743800,1,0,0],[3744159,1,0,0],[3744160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="miniboss_radiance" && r.at===3743800 && r.actor===-1 && r.target===0);
   const expected={"key":"miniboss_radiance","actor":-1,"at":3743800,"target":0,"point":[23964,9923],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[23965,9923]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['miniboss_radiance','badges',{"at":1759533,"views":[[1759532,0,0,0],[1759533,1,0,0],[1773432,1,0,0],[1773433,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_miniboss_radiance_debuff");
   const status=statuses[3].find(s=>s.skill==="miniboss_radiance" && s.kind==="modifier_miniboss_radiance_debuff" && s.from===1759.533 && s.auraSerial===136751);
   assert.ok(status);
   const interval={"from":1759.533,"end":1773.433,"target":3,"expectedEnd":1760.033,"kind":"modifier_miniboss_radiance_debuff","skill":"miniboss_radiance","mask":5,"flags":8,"removed":1773.433,"auraSerial":136751};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_miniboss_radiance_debuff","skill":"miniboss_radiance","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
