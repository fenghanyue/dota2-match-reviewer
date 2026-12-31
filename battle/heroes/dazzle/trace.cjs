// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165559999':[
  ['dazzle_innate_weave','innates',{"at":165800,"views":[[165799,0,0,0],[165800,1,0,1],[172866,1,0,1],[172867,0,0,0]],"slot":9},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(9,ms/1000,side).filter(r=>r.key==="dazzle_innate_weave");
   const expected={"key":"dazzle_innate_weave"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":4509,"at":165.8,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_poison_touch','flights',{"at":77683,"views":[[77399,0,0,0],[77400,1,0,1],[77683,1,0,1],[77966,1,0,1],[77967,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="dazzle_poison_touch" && r.cast===16 && r.handle===1073742069);
   const expected={"key":"dazzle_poison_touch","actor":9,"target":4,"attack":false,"head":[21599.83582089552,11675.373134328358],"tail":[21745.60902255639,11858.90977443609],"cast":16,"handle":1073742069,"from":77400,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742070}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_nothl_projection','casts',{"at":615267,"views":[[615266,0,0,0],[615267,1,1,1],[616026,1,1,1],[616027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dazzle_nothl_projection" && r.cast===515 && r.actor===9);
   const expected={"key":"dazzle_nothl_projection","item":false,"actor":9,"point":[14537,21257],"aim":null,"origin":[14537,21257],"at":615267,"cast":515,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14538,21257]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_poison_touch','casts',{"at":77367,"views":[[77366,0,0,0],[77367,1,1,1],[78126,1,1,1],[78127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dazzle_poison_touch" && r.cast===16 && r.actor===9);
   const expected={"key":"dazzle_poison_touch","item":false,"actor":9,"point":[21821,11969],"aim":[21489,11464],"origin":[21821,11969],"at":77367,"cast":16,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21822,11969]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_poison_touch','hits',{"at":77800,"views":[[77799,0,0,0],[77800,1,1,1],[78159,1,1,1],[78160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dazzle_poison_touch" && r.at===77800 && r.actor===9 && r.target===4);
   const expected={"key":"dazzle_poison_touch","actor":9,"at":77800,"target":4,"point":[21387,11434],"phase":0,"heal":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21388,11434]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_shadow_wave','casts',{"at":165767,"views":[[165766,0,0,0],[165767,1,1,1],[166526,1,1,1],[166527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dazzle_shadow_wave" && r.cast===92 && r.actor===9);
   const expected={"key":"dazzle_shadow_wave","item":false,"actor":9,"point":[22656.4776119403,11317.925373134329],"aim":[22337,11092],"origin":[22655,11313],"at":165767,"cast":92,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22656,11313]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_shadow_wave','hits',{"at":165767,"views":[[165766,0,0,0],[165767,1,1,1],[166126,1,1,1],[166127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dazzle_shadow_wave" && r.at===165767 && r.actor===9 && r.target===9);
   const expected={"key":"dazzle_shadow_wave","actor":9,"at":165767,"target":9,"point":[22655,11313],"phase":0,"heal":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22656,11313]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_shallow_grave','casts',{"at":623267,"views":[[623266,0,0,0],[623267,1,1,1],[624026,1,1,1],[624027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dazzle_shallow_grave" && r.cast===527 && r.actor===9);
   const expected={"key":"dazzle_shallow_grave","item":false,"actor":9,"point":[12935,20761],"aim":[12114,20766],"origin":[12935,20761],"at":623267,"cast":527,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12936,20761]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dazzle_shallow_grave','hits',{"at":626400,"views":[[626399,0,0,0],[626400,1,1,1],[626759,1,1,1],[626760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dazzle_shallow_grave" && r.at===626400 && r.actor===9 && r.target===5);
   const expected={"key":"dazzle_shallow_grave","actor":9,"at":626400,"target":5,"point":[11982,21175],"phase":0,"heal":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11983,21175]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
