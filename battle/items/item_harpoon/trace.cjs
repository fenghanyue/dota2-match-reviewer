// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_harpoon','casts',{"at":2093367,"views":[[2093366,0,0,0],[2093367,1,1,1],[2094816,1,1,1],[2094817,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_harpoon" && r.cast===1960 && r.actor===0);
   const expected={"key":"item_harpoon","item":true,"actor":0,"point":[18778.4776119403,17371.940298507463],"aim":[18731,17210],"origin":[18780,17376],"at":2093367,"cast":1960,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[18781,17376]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165559999':[
  ['item_harpoon','badges',{"at":2207067,"views":[[2207066,0,0,0],[2207067,1,0,0],[2207366,1,0,0],[2207367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_item_harpoon_pull");
   const status=statuses[0].find(s=>s.skill==="item_harpoon" && s.kind==="modifier_item_harpoon_pull" && s.from===2207.067);
   assert.ok(status);
   const interval={"from":2207.067,"end":2207.367,"target":0,"expectedEnd":2207.367,"kind":"modifier_item_harpoon_pull","skill":"item_harpoon","mask":15,"flags":16,"removed":2207.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_item_harpoon_pull","skill":"item_harpoon","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_harpoon','flights',{"at":1904883,"views":[[1904666,0,0,0],[1904667,1,0,0],[1904883,1,0,0],[1905099,1,0,0],[1905100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="item_harpoon" && r.cast===2287 && r.handle===1073759712);
   const expected={"key":"item_harpoon","actor":-1,"target":1,"attack":false,"head":[15401.503759398496,14585.954887218046],"tail":[15047.646616541353,14521.721804511279],"cast":2287,"handle":1073759712,"from":1904667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073759713}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
