// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679289':[
  ['item_metamorphic_mandible','badges',{"at":1256432,"views":[[1251432,0,0,0],[1251433,0,0,0],[1256432,1,1,0],[1256433,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_metamorphic_mandible_active");
   const status=statuses[2].find(s=>s.skill==="item_metamorphic_mandible" && s.kind==="modifier_metamorphic_mandible_active" && s.from===1251.433);
   assert.ok(status);
   const interval={"from":1251.433,"end":1256.433,"target":2,"expectedEnd":1256.433,"kind":"modifier_metamorphic_mandible_active","skill":"item_metamorphic_mandible","mask":5,"flags":0,"removed":1256.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_metamorphic_mandible_active","skill":"item_metamorphic_mandible","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_metamorphic_mandible','casts',{"at":1251433,"views":[[1251432,0,0,0],[1251433,1,1,0],[1252882,1,1,0],[1252883,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_metamorphic_mandible" && r.cast===988 && r.actor===2);
   const expected={"key":"item_metamorphic_mandible","item":true,"actor":2,"point":[21428.255639097744,10225.857142857143],"aim":null,"origin":[21429,10240],"at":1251433,"cast":988,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21430,10240]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
