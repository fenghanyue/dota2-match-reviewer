// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249957':[
  ['marci_companion_run','areas',{"at":122800,"views":[[122799,0,0,0],[122800,1,0,1],[123074,1,0,1],[123075,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="marci_companion_run" && r.cast===56 && r.owner===13551083);
   const expected={"key":"marci_companion_run","actor":5,"cast":56,"owner":13551083,"point":[16142.223,16261.103],"radius":300,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_companion_run','moves',{"at":122000,"views":[[121999,0,0,0],[122000,1,1,1],[122266,1,1,1],[122267,2,2,2]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="marci_companion_run" && r.cast===56 && r.actor===5);
   const expected={"key":"marci_companion_run","cast":56,"actor":5,"handle":13551083,"origin":[16460,16538],"dest":[16451,16537],"ended":false,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[16461,16538]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_grapple','areas',{"at":42300,"views":[[42299,0,0,0],[42300,1,0,1],[42574,1,0,1],[42575,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="marci_grapple" && r.cast===18 && r.owner===13551083);
   const expected={"key":"marci_grapple","actor":5,"cast":18,"owner":13551083,"point":[15752.585,15960.305],"radius":300,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_grapple','moves',{"at":42333,"views":[[41832,0,0,0],[41833,1,1,1],[42332,1,1,1],[42333,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="marci_grapple" && r.cast===18 && r.actor===0);
   const expected={"key":"marci_grapple","cast":18,"actor":0,"handle":1459500,"origin":[15231,15728],"dest":[15745,15955],"ended":true,"ally":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15232,15728]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_unleash','areas',{"at":487467,"views":[[487466,0,0,0],[487467,1,0,1],[487741,1,0,1],[487742,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="marci_unleash" && r.cast===329 && r.owner===13551083);
   const expected={"key":"marci_unleash","actor":5,"cast":329,"owner":13551083,"point":[16726.531,16735.527],"radius":800,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:801}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_bodyguard','casts',{"at":1138533,"views":[[1138532,0,0,0],[1138533,1,0,1],[1139292,1,0,1],[1139293,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="marci_bodyguard" && r.cast===1047 && r.actor===5);
   const expected={"key":"marci_bodyguard","item":false,"actor":5,"point":[15843,15802],"aim":[16197,16103],"origin":[15843,15802],"at":1138533,"cast":1047,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15844,15802]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_companion_run','casts',{"at":122000,"views":[[121999,0,0,0],[122000,1,1,1],[122759,1,1,1],[122760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="marci_companion_run" && r.cast===56 && r.actor===5);
   const expected={"key":"marci_companion_run","item":false,"actor":5,"point":[16451,16537],"aim":null,"origin":[16451,16537],"at":122000,"cast":56,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16452,16537]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_companion_run','hits',{"at":238733,"views":[[238732,0,0,0],[238733,1,1,1],[239092,1,1,1],[239093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="marci_companion_run" && r.at===238733 && r.actor===5 && r.target===0);
   const expected={"key":"marci_companion_run","actor":5,"at":238733,"target":0,"point":[16131,16567],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16132,16567]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_grapple','casts',{"at":41833,"views":[[41832,0,0,0],[41833,1,1,1],[42592,1,1,1],[42593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="marci_grapple" && r.cast===18 && r.actor===5);
   const expected={"key":"marci_grapple","item":false,"actor":5,"point":[15525,15858],"aim":null,"origin":[15525,15858],"at":41833,"cast":18,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15526,15858]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_grapple','hits',{"at":42300,"views":[[42299,0,0,0],[42300,1,1,1],[42659,1,1,1],[42660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="marci_grapple" && r.at===42300 && r.actor===5 && r.target===0);
   const expected={"key":"marci_grapple","actor":5,"at":42300,"target":0,"point":[15745,15955],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15746,15955]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_unleash','casts',{"at":482933,"views":[[482932,0,0,0],[482933,1,1,1],[483692,1,1,1],[483693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="marci_unleash" && r.cast===329 && r.actor===5);
   const expected={"key":"marci_unleash","item":false,"actor":5,"point":[16861,16753],"aim":null,"origin":[16861,16753],"at":482933,"cast":329,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16862,16753]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['marci_unleash','hits',{"at":1140567,"views":[[1140566,0,0,0],[1140567,1,1,1],[1140926,1,1,1],[1140927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="marci_unleash" && r.at===1140567 && r.actor===5 && r.target===0);
   const expected={"key":"marci_unleash","actor":5,"at":1140567,"target":0,"point":[16220,16448],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16221,16448]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399977':[
  ['marci_bodyguard','badges',{"at":1638200,"views":[[1638199,0,0,0],[1638200,1,1,1],[1645199,1,1,0],[1645200,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_marci_bodyguarded");
   const status=statuses[1].find(s=>s.skill==="marci_bodyguard" && s.kind==="modifier_marci_bodyguarded" && s.from===1638.2);
   assert.ok(status);
   const interval={"from":1638.2,"end":1645.2,"target":1,"expectedEnd":1645.2,"kind":"modifier_marci_bodyguarded","skill":"marci_bodyguard","mask":15,"flags":0,"removed":1645.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_marci_bodyguarded","skill":"marci_bodyguard","rank":5,"benefit":null};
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
