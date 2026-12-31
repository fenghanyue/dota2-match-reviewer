// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['omniknight_purification','casts',{"at":113833,"views":[[113832,0,0,0],[113833,1,1,1],[114592,1,1,1],[114593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="omniknight_purification" && r.cast===42 && r.actor===2);
   const expected={"key":"omniknight_purification","item":false,"actor":2,"point":[9818,18943],"aim":[9943,18567],"origin":[9818,18943],"at":113833,"cast":42,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9819,18943]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['omniknight_purification','hits',{"at":289733,"views":[[289732,0,0,0],[289733,1,1,1],[290092,1,1,1],[290093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="omniknight_purification" && r.at===289733 && r.actor===2 && r.target===8);
   const expected={"key":"omniknight_purification","actor":2,"at":289733,"target":8,"point":[9946,18554],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9947,18554]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167618065':[
  ['omniknight_degen_aura','badges',{"at":1616433,"views":[[1616432,0,0,0],[1616433,1,1,1],[1618499,1,1,1],[1618500,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_omniknight_degen_aura_effect");
   const status=statuses[0].find(s=>s.skill==="omniknight_degen_aura" && s.kind==="modifier_omniknight_degen_aura_effect" && s.from===1616.433 && s.auraSerial===124574);
   assert.ok(status);
   const interval={"from":1616.433,"end":1618.5,"target":0,"expectedEnd":1617.433,"kind":"modifier_omniknight_degen_aura_effect","skill":"omniknight_degen_aura","mask":15,"flags":8,"removed":1618.5,"auraSerial":124574};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_omniknight_degen_aura_effect","skill":"omniknight_degen_aura","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['omniknight_guardian_angel','badges',{"at":1210900,"views":[[1210899,0,0,0],[1210900,1,1,1],[1211332,1,1,1],[1211333,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_omninight_guardian_angel");
   const status=statuses[5].find(s=>s.skill==="omniknight_guardian_angel" && s.kind==="modifier_omninight_guardian_angel" && s.from===1210.9 && s.auraSerial===90558);
   assert.ok(status);
   const interval={"from":1210.9,"end":1211.333,"target":5,"expectedEnd":1210.95,"kind":"modifier_omninight_guardian_angel","skill":"omniknight_guardian_angel","mask":15,"flags":8,"removed":1211.333,"auraSerial":90558};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_omninight_guardian_angel","skill":"omniknight_guardian_angel","rank":4,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['omniknight_hammer_of_purity','badges',{"at":739900,"views":[[739899,0,0,0],[739900,1,1,1],[740099,1,1,1],[740100,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_omniknight_hammer_of_purity_bomb");
   const status=statuses[2].find(s=>s.skill==="omniknight_hammer_of_purity" && s.kind==="modifier_omniknight_hammer_of_purity_bomb" && s.from===739.9);
   assert.ok(status);
   const interval={"from":739.9,"end":740.1,"target":2,"expectedEnd":740.1,"kind":"modifier_omniknight_hammer_of_purity_bomb","skill":"omniknight_hammer_of_purity","mask":15,"flags":0,"removed":740.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_omniknight_hammer_of_purity_bomb","skill":"omniknight_hammer_of_purity","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['omniknight_martyr','badges',{"at":815100,"views":[[815099,0,0,0],[815100,1,0,1],[820099,1,0,1],[820100,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_omniknight_martyr");
   const status=statuses[6].find(s=>s.skill==="omniknight_martyr" && s.kind==="modifier_omniknight_martyr" && s.from===815.1);
   assert.ok(status);
   const interval={"from":815.1,"end":820.1,"target":6,"expectedEnd":820.1,"kind":"modifier_omniknight_martyr","skill":"omniknight_martyr","mask":15,"flags":0,"removed":820.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_omniknight_martyr","skill":"omniknight_martyr","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['omniknight_purification','badges',{"at":2080067,"views":[[2080066,0,0,0],[2080067,1,0,1],[2083066,1,0,1],[2083067,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_omniknight_purification_recast");
   const status=statuses[5].find(s=>s.skill==="omniknight_purification" && s.kind==="modifier_omniknight_purification_recast" && s.from===2080.067);
   assert.ok(status);
   const interval={"from":2080.067,"end":2083.067,"target":5,"expectedEnd":2083.067,"kind":"modifier_omniknight_purification_recast","skill":"omniknight_purification","mask":10,"flags":0,"removed":2083.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_omniknight_purification_recast","skill":"omniknight_purification","rank":5,"benefit":null};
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
