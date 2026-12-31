// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['legion_commander_outfight_them','badges',{"at":867733,"views":[[867732,0,0,0],[867733,1,0,1],[873732,1,0,1],[873733,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_legion_commander_outfight_them_buff");
   const status=statuses[5].find(s=>s.skill==="legion_commander_outfight_them" && s.kind==="modifier_legion_commander_outfight_them_buff" && s.from===867.733);
   assert.ok(status);
   const interval={"from":867.733,"end":873.733,"target":5,"expectedEnd":873.733,"kind":"modifier_legion_commander_outfight_them_buff","skill":"legion_commander_outfight_them","mask":15,"flags":0,"removed":874.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_legion_commander_outfight_them_buff","skill":"legion_commander_outfight_them","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['legion_commander_outfight_them','innates',{"at":4467,"views":[[4466,1,0,1],[4467,1,0,1],[10466,1,0,1],[10467,1,0,1]],"slot":6},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(6,ms/1000,side).filter(r=>r.key==="legion_commander_outfight_them");
   const expected={"key":"legion_commander_outfight_them"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":374,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['legion_commander_duel','casts',{"at":668800,"views":[[668799,0,0,0],[668800,1,1,1],[669559,1,1,1],[669560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="legion_commander_duel" && r.cast===798 && r.actor===6);
   const expected={"key":"legion_commander_duel","item":false,"actor":6,"point":[14860,20188],"aim":null,"origin":[14860,20188],"at":668800,"cast":798,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14861,20188]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['legion_commander_press_the_attack','areas',{"at":2057667,"views":[[2057666,0,0,0],[2057667,1,1,1],[2057799,1,1,1],[2057800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="legion_commander_press_the_attack" && r.cast===3249 && r.owner===12978343);
   const expected={"key":"legion_commander_press_the_attack","actor":9,"cast":3249,"owner":12978343,"point":[12930.719,20459.125],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":5465,"from":2057667};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
