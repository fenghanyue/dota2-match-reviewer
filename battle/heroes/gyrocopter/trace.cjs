// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['gyrocopter_afterburner','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(9,ms/1000,side).filter(r=>r.key==="gyrocopter_afterburner");
   const expected={"key":"gyrocopter_afterburner"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(44200);
   assert.ok(innate);
   verify(innate);
   const first={"serial":386,"at":44.2,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[44199,1,0,1],[44200,1,0,1],[49199,1,0,1],[49200,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_call_down','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="gyrocopter_call_down" && r.cast===562 && r.owner===15419489);
   const expected={"key":"gyrocopter_call_down","actor":9,"cast":562,"owner":15419489,"point":[22782.86,13160.592],"radius":425,"warning":true,"shape":1,"unit":false,"unitKey":null,"axis":null,"phase":-2,"normal":0,"from":601933};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(601933);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:426}),assert.AssertionError);
   const views=[[601932,0,0,0],[601933,1,0,1],[604412,1,0,1],[604413,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['gyrocopter_homing_missile','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[1].find(s=>s.skill==="gyrocopter_homing_missile" && s.kind==="modifier_stunned" && s.from===782.167);
   assert.ok(status);
   const interval={"from":782.167,"end":784.667,"target":1,"expectedEnd":784.667,"kind":"modifier_stunned","skill":"gyrocopter_homing_missile","mask":15,"flags":0,"removed":784.667};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"gyrocopter_homing_missile","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(782167);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[782166,0,0,0],[782167,1,0,1],[784666,1,0,1],[784667,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
