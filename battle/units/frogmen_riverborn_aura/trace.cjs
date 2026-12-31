// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189874':[
  ['frogmen_riverborn_aura','badges',{"at":1834433,"views":[[1834432,0,0,0],[1834433,1,0,0],[1838266,1,0,0],[1838267,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_frogmen_riverborn_aura_bonus");
   const status=statuses[1].find(s=>s.skill==="frogmen_riverborn_aura" && s.kind==="modifier_frogmen_riverborn_aura_bonus" && s.from===1834.433 && s.auraSerial===58822);
   assert.ok(status);
   const interval={"from":1834.433,"end":1838.267,"target":1,"expectedEnd":1834.933,"kind":"modifier_frogmen_riverborn_aura_bonus","skill":"frogmen_riverborn_aura","mask":5,"flags":8,"removed":1838.267,"auraSerial":58822};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_frogmen_riverborn_aura_bonus","skill":"frogmen_riverborn_aura","rank":5,"benefit":null};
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
