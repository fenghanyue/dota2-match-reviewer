// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249957':[
  ['bane_enfeeble','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bane_enfeeble_effect");
   const status=statuses[5].find(s=>s.skill==="bane_enfeeble" && s.kind==="modifier_bane_enfeeble_effect" && s.from===1206.067);
   assert.ok(status);
   const interval={"from":1206.067,"end":1206.967,"target":5,"expectedEnd":1215.067,"kind":"modifier_bane_enfeeble_effect","skill":"bane_enfeeble","mask":15,"flags":0,"removed":1206.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bane_enfeeble_effect","skill":"bane_enfeeble","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1206067);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1206066,0,0,0],[1206067,1,1,1],[1206966,1,1,1],[1206967,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_fiends_grip','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_bane_fiends_grip_cast_illusion");
   const status=statuses[1].find(s=>s.skill==="bane_fiends_grip" && s.kind==="modifier_bane_fiends_grip_cast_illusion" && s.from===3938.467);
   assert.ok(status);
   const interval={"from":3938.467,"end":3938.5,"target":1,"expectedEnd":3944.242875,"kind":"modifier_bane_fiends_grip_cast_illusion","skill":"bane_fiends_grip","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bane_fiends_grip_cast_illusion","skill":"bane_fiends_grip","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(3938467);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[3938466,0,0,0],[3938467,1,1,1],[3938499,1,1,1],[3938500,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_fiends_grip','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="bane_fiends_grip" && r.cast===573);
   const expected={"key":"bane_fiends_grip","actor":1,"cast":573,"dest":null,"elapsed":2583,"normal":5130};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(734950);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:2584}),assert.AssertionError);
   const views=[[732366,0,0,0],[732367,1,1,1],[734950,1,1,1],[737532,1,1,1],[737533,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_nightmare','actions',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="bane_nightmare" && r.at===1616333);
   const expected={"key":"bane_nightmare","actor":1,"point":[17150,19442],"at":1616333,"type":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(1616333);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:1616334}),assert.AssertionError);
   const views=[[1616332,0,0,0],[1616333,1,1,0],[1617092,1,1,0],[1617093,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
