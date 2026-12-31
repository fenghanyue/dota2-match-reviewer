// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249949':[
  ['tidehunter_anchor_smash','areas',{"at":61467,"views":[[61466,0,0,0],[61467,1,1,1],[61741,1,1,1],[61742,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tidehunter_anchor_smash" && r.cast===20 && r.owner===7995715);
   const expected={"key":"tidehunter_anchor_smash","actor":8,"cast":20,"owner":7995715,"point":[22357.344,11137.625],"radius":375,"impact":true,"phase":0,"from":61467};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:376}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_dead_in_the_water','flights',{"at":1603100,"views":[[1602932,0,0,0],[1602933,1,0,0],[1603100,1,0,1],[1603266,1,0,1],[1603267,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tidehunter_dead_in_the_water" && r.cast===1495 && r.handle===1073753273);
   const expected={"key":"tidehunter_dead_in_the_water","actor":8,"target":0,"attack":false,"head":[17498.93233082707,17400.24060150376],"tail":[17453,17561],"cast":1495,"handle":1073753273,"from":1602933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073753274}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_gush','flights',{"at":93050,"views":[[92932,0,0,0],[92933,1,0,1],[93050,1,0,1],[93166,1,0,1],[93167,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="tidehunter_gush" && r.cast===34 && r.handle===1073742290);
   const expected={"key":"tidehunter_gush","actor":8,"target":2,"attack":false,"head":[22247.850746268658,12190.731343283582],"tail":[22426,11959],"cast":34,"handle":1073742290,"from":92933,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742291}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_kraken_shell','badges',{"at":349000,"views":[[348999,0,0,0],[349000,1,1,1],[352999,1,1,1],[353000,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_tidehunter_kraken_shell_boost");
   const status=statuses[8].find(s=>s.skill==="tidehunter_kraken_shell" && s.kind==="modifier_tidehunter_kraken_shell_boost" && s.from===349);
   assert.ok(status);
   const interval={"from":349,"end":353,"target":8,"expectedEnd":353,"kind":"modifier_tidehunter_kraken_shell_boost","skill":"tidehunter_kraken_shell","mask":15,"flags":0,"removed":353};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tidehunter_kraken_shell_boost","skill":"tidehunter_kraken_shell","rank":4,"benefit":true,"detail":"tide-kraken"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_leviathans_catch','innates',{"at":78000,"views":[[77999,1,0,1],[78000,1,0,1],[253999,1,0,1],[254000,1,0,1]],"slot":8},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(8,ms/1000,side).filter(r=>r.key==="tidehunter_leviathans_catch");
   const expected={"key":"tidehunter_leviathans_catch"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":371,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_ravage','areas',{"at":635267,"views":[[635266,0,0,0],[635267,1,1,1],[636990,1,1,1],[636991,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="tidehunter_ravage" && r.cast===445 && r.owner===7995715);
   const expected={"key":"tidehunter_ravage","actor":8,"cast":445,"owner":7995715,"point":[22697.145,13472.721],"radius":1250,"warning":false,"shape":1,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":1724,"from":635267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_ravage','badges',{"at":635267,"views":[[635266,0,0,0],[635267,1,1,1],[637266,1,1,1],[637267,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_tidehunter_ravage");
   const status=statuses[0].find(s=>s.skill==="tidehunter_ravage" && s.kind==="modifier_tidehunter_ravage" && s.from===635.267);
   assert.ok(status);
   const interval={"from":635.267,"end":637.267,"target":0,"expectedEnd":637.267,"kind":"modifier_tidehunter_ravage","skill":"tidehunter_ravage","mask":15,"flags":1,"removed":637.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_tidehunter_ravage","skill":"tidehunter_ravage","rank":1,"benefit":false,"detail":"tide-ravage"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_anchor_smash','casts',{"at":61467,"views":[[61466,0,0,0],[61467,1,1,1],[62226,1,1,1],[62227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tidehunter_anchor_smash" && r.cast===20 && r.actor===8);
   const expected={"key":"tidehunter_anchor_smash","item":false,"actor":8,"point":[22357,11138],"aim":null,"origin":[22357,11138],"at":61467,"cast":20,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22358,11138]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_anchor_smash','hits',{"at":87367,"views":[[87366,0,0,0],[87367,1,1,1],[87726,1,1,1],[87727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tidehunter_anchor_smash" && r.at===87367 && r.actor===8 && r.target===1);
   const expected={"key":"tidehunter_anchor_smash","actor":8,"at":87367,"target":1,"point":[22309,10652],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22310,10652]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_dead_in_the_water','casts',{"at":1602967,"views":[[1602966,0,0,0],[1602967,1,1,1],[1603726,1,1,1],[1603727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tidehunter_dead_in_the_water" && r.cast===1495 && r.actor===8);
   const expected={"key":"tidehunter_dead_in_the_water","item":false,"actor":8,"point":[17454.5223880597,17554.910447761195],"aim":[17552,17211],"origin":[17453,17561],"at":1602967,"cast":1495,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17454,17561]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_gush','casts',{"at":92933,"views":[[92932,0,0,0],[92933,1,1,1],[93692,1,1,1],[93693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tidehunter_gush" && r.cast===34 && r.actor===8);
   const expected={"key":"tidehunter_gush","item":false,"actor":8,"point":[22426,11959],"aim":[22016,12519],"origin":[22426,11959],"at":92933,"cast":34,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22427,11959]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_gush','hits',{"at":93167,"views":[[93166,0,0,0],[93167,1,1,1],[93526,1,1,0],[93527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tidehunter_gush" && r.at===93167 && r.actor===8 && r.target===2);
   const expected={"key":"tidehunter_gush","actor":8,"at":93167,"target":2,"point":[21955,12519],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21956,12519]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_kraken_shell','casts',{"at":349000,"views":[[348999,0,0,0],[349000,1,1,1],[349759,1,1,1],[349760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tidehunter_kraken_shell" && r.cast===216 && r.actor===8);
   const expected={"key":"tidehunter_kraken_shell","item":false,"actor":8,"point":[22626,13478],"aim":null,"origin":[22626,13478],"at":349000,"cast":216,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22627,13478]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_ravage','casts',{"at":635267,"views":[[635266,0,0,0],[635267,1,1,1],[636026,1,1,1],[636027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="tidehunter_ravage" && r.cast===445 && r.actor===8);
   const expected={"key":"tidehunter_ravage","item":false,"actor":8,"point":[22697,13473],"aim":null,"origin":[22697,13473],"at":635267,"cast":445,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22698,13473]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['tidehunter_ravage','hits',{"at":635800,"views":[[635799,0,0,0],[635800,1,1,1],[636159,1,1,1],[636160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="tidehunter_ravage" && r.at===635800 && r.actor===8 && r.target===0);
   const expected={"key":"tidehunter_ravage","actor":8,"at":635800,"target":0,"point":[22638,13387],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22639,13387]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
