// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['ogre_bruiser_ogre_smash','badges',{"at":956800,"views":[[956799,0,0,0],[956800,1,0,0],[959232,1,0,0],[959233,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[2].find(s=>s.skill==="ogre_bruiser_ogre_smash" && s.kind==="modifier_stunned" && s.from===956.8);
   assert.ok(status);
   const interval={"from":956.8,"end":959.233,"target":2,"expectedEnd":959.1999999999999,"kind":"modifier_stunned","skill":"ogre_bruiser_ogre_smash","mask":5,"flags":0,"removed":959.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"ogre_bruiser_ogre_smash","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_bruiser_ogre_smash','hits',{"at":956800,"views":[[956799,0,0,0],[956800,1,0,0],[957159,1,0,0],[957160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ogre_bruiser_ogre_smash" && r.at===956800 && r.actor===-1 && r.target===2);
   const expected={"key":"ogre_bruiser_ogre_smash","actor":-1,"at":956800,"target":2,"point":[22890,8817],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22891,8817]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
