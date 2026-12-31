// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167618065':[
  ['dark_troll_warlord_ensnare','badges',{"at":1316667,"views":[[1316666,0,0,0],[1316667,1,0,0],[1318432,1,0,0],[1318433,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_dark_troll_warlord_ensnare");
   const status=statuses[6].find(s=>s.skill==="dark_troll_warlord_ensnare" && s.kind==="modifier_dark_troll_warlord_ensnare" && s.from===1316.667);
   assert.ok(status);
   const interval={"from":1316.667,"end":1318.433,"target":6,"expectedEnd":1318.417,"kind":"modifier_dark_troll_warlord_ensnare","skill":"dark_troll_warlord_ensnare","mask":15,"flags":2,"removed":1318.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_troll_warlord_ensnare","skill":"dark_troll_warlord_ensnare","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_troll_warlord_ensnare','flights',{"at":1316417,"views":[[1316066,0,0,0],[1316067,1,0,0],[1316417,1,0,0],[1316766,1,0,0],[1316767,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="dark_troll_warlord_ensnare" && r.cast===2054 && r.handle===1073751866);
   const expected={"key":"dark_troll_warlord_ensnare","actor":-1,"target":6,"attack":false,"head":[16151.65671641791,20839.373134328358],"tail":[15948.729323308271,20660.72180451128],"cast":2054,"handle":1073751866,"from":1316067,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073751867}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
