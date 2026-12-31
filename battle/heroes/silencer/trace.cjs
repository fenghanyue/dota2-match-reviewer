// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['silencer_curse_of_the_silent','areas',{"at":155400,"views":[[155399,0,0,0],[155400,1,1,0],[155674,1,1,0],[155675,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="silencer_curse_of_the_silent" && r.cast===336 && r.owner===0);
   const expected={"key":"silencer_curse_of_the_silent","actor":0,"cast":336,"owner":0,"point":[22464.373,12167.971],"radius":350,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:351}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['silencer_glaives_of_wisdom','actions',{"at":162200,"views":[[162199,0,0,0],[162200,1,1,0],[162959,1,1,0],[162960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key==="silencer_glaives_of_wisdom" && r.at===162200);
   const expected={"key":"silencer_glaives_of_wisdom","actor":0,"point":[22601.5,12572.5],"at":162200,"type":1};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [action]=rows(probe);
   assert.ok(action);
   verify(action);
   assert.throws(()=>verify({...action,at:162201}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['silencer_last_word','areas',{"at":2229700,"views":[[2229699,0,0,0],[2229700,1,1,0],[2229974,1,1,0],[2229975,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="silencer_last_word" && r.cast===7524 && r.owner===0);
   const expected={"key":"silencer_last_word","actor":0,"cast":7524,"owner":0,"point":[18837.084,18183.986],"radius":250,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['silencer_curse_of_the_silent','casts',{"at":155400,"views":[[155399,0,0,0],[155400,1,1,0],[156159,1,1,0],[156160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="silencer_curse_of_the_silent" && r.cast===336 && r.actor===0);
   const expected={"key":"silencer_curse_of_the_silent","item":false,"actor":0,"point":[21761,11706],"aim":null,"origin":[21761,11706],"at":155400,"cast":336,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21762,11706]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['silencer_curse_of_the_silent','hits',{"at":155400,"views":[[155399,0,0,0],[155400,1,1,0],[155729,1,1,0],[155730,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="silencer_curse_of_the_silent" && r.at===155400 && r.actor===0 && r.target===6);
   const expected={"key":"silencer_curse_of_the_silent","point":[22569.5,12208.5],"actor":0,"target":6,"handle":11617773,"at":155400,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22570.5,12208.5]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['silencer_last_word','casts',{"at":156367,"views":[[156366,0,0,0],[156367,1,1,0],[157126,1,1,0],[157127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="silencer_last_word" && r.cast===343 && r.actor===0);
   const expected={"key":"silencer_last_word","item":false,"actor":0,"point":[21827,11852],"aim":[22648,12377],"origin":[21827,11852],"at":156367,"cast":343,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21828,11852]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['silencer_last_word','hits',{"at":160367,"views":[[160366,0,0,0],[160367,1,1,1],[160726,1,1,1],[160727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="silencer_last_word" && r.at===160367 && r.actor===0 && r.target===6);
   const expected={"key":"silencer_last_word","actor":0,"at":160367,"target":6,"handle":11617773,"point":[22811,12981],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22812,12981]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399881':[
  ['silencer_glaives_of_wisdom','flights',{"at":2166266,"views":[[2166199,0,0,0],[2166200,1,0,0],[2166266,1,0,0],[2166332,1,0,0],[2166333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="silencer_glaives_of_wisdom" && r.cast===-1 && r.handle===1073757745);
   const expected={"key":"silencer_glaives_of_wisdom","actor":-1,"target":-1,"attack":false,"head":[17488.79104477612,17296.850746268658],"tail":[17525,17344],"cast":-1,"handle":1073757745,"from":2166200,"targetHandle":13961453};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073757746}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['silencer_global_silence','casts',{"at":734000,"views":[[733999,0,0,0],[734000,1,1,1],[735449,1,1,1],[735450,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="silencer_global_silence" && r.cast===668 && r.actor===0);
   const expected={"key":"silencer_global_silence","item":false,"actor":0,"point":[10931,19186],"aim":null,"origin":[10931,19186],"at":734000,"cast":668,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10932,19186]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
