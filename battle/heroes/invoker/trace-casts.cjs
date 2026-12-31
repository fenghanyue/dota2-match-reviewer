// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['invoker_chaos_meteor','casts',{"at":374333,"views":[[374332,0,0,0],[374333,1,1,1],[375092,1,1,1],[375093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_chaos_meteor" && r.cast===331 && r.actor===0);
   const expected={"key":"invoker_chaos_meteor","item":false,"actor":0,"point":[16863,16729],"aim":null,"origin":[16863,16729],"at":374333,"cast":331,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16864,16729]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_cold_snap','casts',{"at":561567,"views":[[561566,0,0,0],[561567,1,1,1],[562326,1,1,1],[562327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_cold_snap" && r.cast===659 && r.actor===0);
   const expected={"key":"invoker_cold_snap","item":false,"actor":0,"point":[10306.58208955224,22074.492537313432],"aim":[11013,21994],"origin":[10312,22074],"at":561567,"cast":659,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10313,22074]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_deafening_blast','casts',{"at":1038500,"views":[[1038499,0,0,0],[1038500,1,1,1],[1039259,1,1,1],[1039260,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_deafening_blast" && r.cast===1407 && r.actor===0);
   const expected={"key":"invoker_deafening_blast","item":false,"actor":0,"point":[17300,19452],"aim":null,"origin":[17300,19452],"at":1038500,"cast":1407,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17301,19452]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_emp','casts',{"at":1838700,"views":[[1838699,0,0,0],[1838700,1,1,0],[1839459,1,1,0],[1839460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_emp" && r.cast===2726 && r.actor===0);
   const expected={"key":"invoker_emp","item":false,"actor":0,"point":[15172,19199],"aim":null,"origin":[15172,19199],"at":1838700,"cast":2726,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15173,19199]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_exort','casts',{"at":47100,"views":[[47099,0,0,0],[47100,1,1,0],[47859,1,1,0],[47860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_exort" && r.cast===26 && r.actor===0);
   const expected={"key":"invoker_exort","item":false,"actor":0,"point":[14921.526315789473,15298.315789473685],"aim":null,"origin":[14925,15307],"at":47100,"cast":26,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14926,15307]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_forge_spirit','casts',{"at":77167,"views":[[77166,0,0,0],[77167,1,1,0],[77926,1,1,0],[77927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_forge_spirit" && r.cast===55 && r.actor===0);
   const expected={"key":"invoker_forge_spirit","item":false,"actor":0,"point":[15346.537313432837,14978.059701492537],"aim":null,"origin":[15349,14982],"at":77167,"cast":55,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15350,14982]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_ghost_walk','casts',{"at":1043367,"views":[[1043366,0,0,0],[1043367,1,1,1],[1044126,1,1,0],[1044127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_ghost_walk" && r.cast===1425 && r.actor===0);
   const expected={"key":"invoker_ghost_walk","item":false,"actor":0,"point":[16996,19505],"aim":null,"origin":[16974,19504],"at":1043367,"cast":1425,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16975,19504]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_ice_wall','casts',{"at":467333,"views":[[467332,0,0,0],[467333,1,1,0],[468092,1,1,0],[468093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_ice_wall" && r.cast===447 && r.actor===0);
   const expected={"key":"invoker_ice_wall","item":false,"actor":0,"point":[14699,12352],"aim":null,"origin":[14699,12352],"at":467333,"cast":447,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14700,12352]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_invoke','casts',{"at":47600,"views":[[47599,0,0,0],[47600,1,1,0],[48359,1,1,0],[48360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_invoke" && r.cast===30 && r.actor===0);
   const expected={"key":"invoker_invoke","item":false,"actor":0,"point":[14975.5,15427],"aim":null,"origin":[14976,15427],"at":47600,"cast":30,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14977,15427]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_quas','casts',{"at":46600,"views":[[46599,0,0,0],[46600,1,1,0],[47359,1,1,0],[47360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_quas" && r.cast===24 && r.actor===0);
   const expected={"key":"invoker_quas","item":false,"actor":0,"point":[14842,15190],"aim":null,"origin":[14842,15190],"at":46600,"cast":24,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14843,15190]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_sun_strike','casts',{"at":7933,"views":[[7932,0,0,0],[7933,1,1,1],[8692,1,1,1],[8693,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_sun_strike" && r.cast===5 && r.actor===0);
   const expected={"key":"invoker_sun_strike","item":false,"actor":0,"point":[13938,16243],"aim":null,"origin":[13938,16243],"at":7933,"cast":5,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13939,16243]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_tornado','casts',{"at":815800,"views":[[815799,0,0,0],[815800,1,1,1],[816559,1,1,1],[816560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_tornado" && r.cast===1048 && r.actor===0);
   const expected={"key":"invoker_tornado","item":false,"actor":0,"point":[19370,17657],"aim":null,"origin":[19370,17657],"at":815800,"cast":1048,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[19371,17657]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['invoker_wex','casts',{"at":371167,"views":[[371166,0,0,0],[371167,1,1,1],[371926,1,1,1],[371927,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="invoker_wex" && r.cast===326 && r.actor===0);
   const expected={"key":"invoker_wex","item":false,"actor":0,"point":[16615,16760],"aim":null,"origin":[16615,16760],"at":371167,"cast":326,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16616,16760]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
