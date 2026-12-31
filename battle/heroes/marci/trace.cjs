// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249957':[
  ['marci_companion_run','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="marci_companion_run" && r.cast===56 && r.owner===13551083);
   const expected={"key":"marci_companion_run","actor":5,"cast":56,"owner":13551083,"point":[16142.223,16261.103],"radius":300,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(122800);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   const views=[[122799,0,0,0],[122800,1,0,1],[123074,1,0,1],[123075,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_companion_run','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="marci_companion_run" && r.cast===56 && r.actor===5);
   const expected={"key":"marci_companion_run","cast":56,"actor":5,"handle":13551083,"origin":[16460,16538],"dest":[16451,16537],"ended":false,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(122000);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[16461,16538]}),assert.AssertionError);
   const views=[[121999,0,0,0],[122000,1,1,1],[122266,1,1,1],[122267,2,2,2]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_grapple','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="marci_grapple" && r.cast===18 && r.owner===13551083);
   const expected={"key":"marci_grapple","actor":5,"cast":18,"owner":13551083,"point":[15752.585,15960.305],"radius":300,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(42300);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   const views=[[42299,0,0,0],[42300,1,0,1],[42574,1,0,1],[42575,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_grapple','moves',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="marci_grapple" && r.cast===18 && r.actor===0);
   const expected={"key":"marci_grapple","cast":18,"actor":0,"handle":1459500,"origin":[15231,15728],"dest":[15745,15955],"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(42333);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15232,15728]}),assert.AssertionError);
   const views=[[41832,0,0,0],[41833,1,1,1],[42332,1,1,1],[42333,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_unleash','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="marci_unleash" && r.cast===329 && r.owner===13551083);
   const expected={"key":"marci_unleash","actor":5,"cast":329,"owner":13551083,"point":[16726.531,16735.527],"radius":800,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(487467);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:801}),assert.AssertionError);
   const views=[[487466,0,0,0],[487467,1,0,1],[487741,1,0,1],[487742,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399977':[
  ['marci_bodyguard','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_marci_bodyguarded");
   const status=statuses[1].find(s=>s.skill==="marci_bodyguard" && s.kind==="modifier_marci_bodyguarded" && s.from===1638.2);
   assert.ok(status);
   const interval={"from":1638.2,"end":1645.2,"target":1,"expectedEnd":1645.2,"kind":"modifier_marci_bodyguarded","skill":"marci_bodyguard","mask":15,"flags":0,"removed":1645.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_marci_bodyguarded","skill":"marci_bodyguard","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1638200);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1638199,0,0,0],[1638200,1,1,1],[1645199,1,1,0],[1645200,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
