// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249957':[
  ['bane_enfeeble','badges',{"at":1206067,"views":[[1206066,0,0,0],[1206067,1,1,1],[1206966,1,1,1],[1206967,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_bane_enfeeble_effect");
   const status=statuses[5].find(s=>s.skill==="bane_enfeeble" && s.kind==="modifier_bane_enfeeble_effect" && s.from===1206.067);
   assert.ok(status);
   const interval={"from":1206.067,"end":1206.967,"target":5,"expectedEnd":1215.067,"kind":"modifier_bane_enfeeble_effect","skill":"bane_enfeeble","mask":15,"flags":0,"removed":1206.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bane_enfeeble_effect","skill":"bane_enfeeble","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_fiends_grip','badges',{"at":3938467,"views":[[3938466,0,0,0],[3938467,1,1,1],[3938499,1,1,1],[3938500,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_bane_fiends_grip_cast_illusion");
   const status=statuses[1].find(s=>s.skill==="bane_fiends_grip" && s.kind==="modifier_bane_fiends_grip_cast_illusion" && s.from===3938.467);
   assert.ok(status);
   const interval={"from":3938.467,"end":3938.5,"target":1,"expectedEnd":3944.242875,"kind":"modifier_bane_fiends_grip_cast_illusion","skill":"bane_fiends_grip","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bane_fiends_grip_cast_illusion","skill":"bane_fiends_grip","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_fiends_grip','channels',{"at":734950,"views":[[732366,0,0,0],[732367,1,1,1],[734950,1,1,1],[737532,1,1,1],[737533,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="bane_fiends_grip" && r.cast===573);
   const expected={"key":"bane_fiends_grip","actor":1,"cast":573,"dest":null,"elapsed":2583,"normal":5130};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:2584}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_nightmare','actions',{"at":1616333,"views":[[1616332,0,0,0],[1616333,1,1,0],[1617092,1,1,0],[1617093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="bane_nightmare" && r.at===1616333);
   const expected={"key":"bane_nightmare","actor":1,"point":[17150,19442],"at":1616333,"type":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:1616334}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_fiends_grip','casts',{"at":732367,"views":[[732366,0,0,0],[732367,1,1,1],[733126,1,1,1],[733127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bane_fiends_grip" && r.cast===573 && r.actor===1);
   const expected={"key":"bane_fiends_grip","item":false,"actor":1,"point":[21014,11326],"aim":[20828,11397],"origin":[21014,11326],"at":732367,"cast":573,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21015,11326]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['bane_nightmare','casts',{"at":1135133,"views":[[1135132,0,0,0],[1135133,1,1,1],[1135892,1,1,1],[1135893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="bane_nightmare" && r.cast===1038 && r.actor===1);
   const expected={"key":"bane_nightmare","item":false,"actor":1,"point":[16148,15953],"aim":[15988,15838],"origin":[16148,15953],"at":1135133,"cast":1038,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16149,15953]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
