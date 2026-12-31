// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['pudge_dismember','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pudge_dismember");
   const status=statuses[0].find(s=>s.skill==="pudge_dismember" && s.kind==="modifier_pudge_dismember" && s.from===570.7);
   assert.ok(status);
   const interval={"from":570.7,"end":573.467,"target":0,"expectedEnd":573.45,"kind":"modifier_pudge_dismember","skill":"pudge_dismember","mask":15,"flags":0,"removed":573.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_dismember","skill":"pudge_dismember","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(570700);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[570699,0,0,0],[570700,1,1,1],[573466,1,1,1],[573467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_dismember','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="pudge_dismember" && r.cast===451);
   const expected={"key":"pudge_dismember","actor":7,"cast":451,"dest":null,"elapsed":1383,"normal":2750,"target":3,"targetHandle":2033040};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(500750);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1384}),assert.AssertionError);
   const views=[[499366,0,0,0],[499367,1,1,1],[500750,1,1,1],[502132,1,1,1],[502133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_dismember','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="pudge_dismember" && r.cast===451 && r.actor===3);
   const expected={"key":"pudge_dismember","cast":451,"origin":[15557,15770],"dest":[15645,15726],"actor":3,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(500667);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15558,15770]}),assert.AssertionError);
   const views=[[499399,0,0,0],[499400,1,0,0],[500666,1,0,0],[500667,1,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_flesh_heap','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_pudge_flesh_heap_block");
   const status=statuses[3].find(s=>s.skill==="pudge_flesh_heap" && s.kind==="modifier_pudge_flesh_heap_block" && s.from===1201.333);
   assert.ok(status);
   const interval={"from":1201.333,"end":1207.467,"target":3,"expectedEnd":1208.816,"kind":"modifier_pudge_flesh_heap_block","skill":"pudge_flesh_heap","mask":15,"flags":0,"removed":1207.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_flesh_heap_block","skill":"pudge_flesh_heap","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1201333);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1201332,0,0,0],[1201333,1,1,1],[1207466,1,1,1],[1207467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_innate_graft_flesh','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(7,ms/1000,side).filter(r=>r.key==="pudge_innate_graft_flesh");
   const expected={"key":"pudge_innate_graft_flesh"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(98800);
   assert.ok(innate);
   verify(innate);
   const first={"serial":363,"at":98.8,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[98799,1,0,1],[98800,1,0,1],[105399,1,0,1],[105400,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="pudge_meat_hook" && r.cast===64 && r.owner===10962363);
   const expected={"key":"pudge_meat_hook","actor":7,"cast":64,"owner":10962363,"point":[19350.252,9971.577],"radius":0,"impact":true,"phase":0,"target":4,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(102800);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[102799,0,0,0],[102800,1,0,1],[103074,1,0,1],[103075,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_pudge_meat_hook");
   const status=statuses[1].find(s=>s.skill==="pudge_meat_hook" && s.kind==="modifier_pudge_meat_hook" && s.from===1927.834);
   assert.ok(status);
   const interval={"from":1927.834,"end":1928.6,"target":1,"expectedEnd":null,"kind":"modifier_pudge_meat_hook","skill":"pudge_meat_hook","mask":15,"flags":16,"removed":1928.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_meat_hook","skill":"pudge_meat_hook","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1927834);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1927833,0,0,0],[1927834,1,0,1],[1928599,1,0,1],[1928600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="pudge_meat_hook" && r.cast===64 && r.handle===462);
   const expected={"key":"pudge_meat_hook","actor":7,"target":4,"attack":false,"head":[19321.1201511,9919.220381399999],"tail":[19350.252,9971.577],"cast":64,"handle":462,"from":102800,"targetHandle":0,"origin":[19350.252,9971.577],"retract":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(102833);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:463}),assert.AssertionError);
   const views=[[102799,0,0,0],[102800,1,0,0],[102833,1,0,0],[102866,1,0,0],[102867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_meat_hook','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="pudge_meat_hook" && r.cast===64 && r.actor===4);
   const expected={"key":"pudge_meat_hook","cast":64,"origin":[19350,9972],"dest":[19369,9873],"actor":4,"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(102867);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[19351,9972]}),assert.AssertionError);
   const views=[[102799,0,0,0],[102800,1,0,0],[102866,1,0,0],[102867,1,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pudge_rot','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_pudge_rot");
   const status=statuses[0].find(s=>s.skill==="pudge_rot" && s.kind==="modifier_pudge_rot" && s.from===98.1 && s.auraSerial===2776);
   assert.ok(status);
   const interval={"from":98.1,"end":99.233,"target":0,"expectedEnd":98.6,"kind":"modifier_pudge_rot","skill":"pudge_rot","mask":15,"flags":8,"removed":99.233,"auraSerial":2776};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pudge_rot","skill":"pudge_rot","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(98100);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[98099,0,0,0],[98100,1,1,1],[99232,0,0,0],[99233,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
