// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522313':[
  ['storm_spirit_ball_lightning','badges',{"at":407567,"views":[[407566,0,0,0],[407567,1,1,1],[407966,1,1,1],[407967,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_storm_spirit_ball_lightning");
   const status=statuses[7].find(s=>s.skill==="storm_spirit_ball_lightning" && s.kind==="modifier_storm_spirit_ball_lightning" && s.from===407.567);
   assert.ok(status);
   const interval={"from":407.567,"end":407.967,"target":7,"expectedEnd":null,"kind":"modifier_storm_spirit_ball_lightning","skill":"storm_spirit_ball_lightning","mask":15,"flags":0,"removed":407.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_storm_spirit_ball_lightning","skill":"storm_spirit_ball_lightning","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_ball_lightning','moves',{"at":407967,"views":[[407566,0,0,0],[407567,1,1,1],[407966,1,1,1],[407967,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="storm_spirit_ball_lightning" && r.cast===389 && r.actor===7);
   const expected={"key":"storm_spirit_ball_lightning","cast":389,"actor":7,"origin":[11123,21683],"dest":[11628,21442],"ended":true,"elapsed":400};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[11124,21683]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_electric_vortex','badges',{"at":740033,"views":[[740032,0,0,0],[740033,1,1,1],[741132,1,1,1],[741133,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_storm_spirit_electric_vortex_pull");
   const status=statuses[0].find(s=>s.skill==="storm_spirit_electric_vortex" && s.kind==="modifier_storm_spirit_electric_vortex_pull" && s.from===740.033);
   assert.ok(status);
   const interval={"from":740.033,"end":741.133,"target":0,"expectedEnd":741.133,"kind":"modifier_storm_spirit_electric_vortex_pull","skill":"storm_spirit_electric_vortex","mask":15,"flags":16,"removed":741.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_storm_spirit_electric_vortex_pull","skill":"storm_spirit_electric_vortex","rank":1,"benefit":false,"detail":"storm-pull"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_electric_vortex','moves',{"at":610767,"views":[[610766,0,0,0],[610767,1,1,1],[611866,1,1,1],[611867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="storm_spirit_electric_vortex" && r.cast===694 && r.actor===1);
   const expected={"key":"storm_spirit_electric_vortex","cast":694,"actor":1,"origin":[15990,15787],"dest":[15989.492537313432,15788.522388059702],"ended":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[15991,15787]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_overload','badges',{"at":495433,"views":[[495432,0,0,0],[495433,1,1,1],[496232,1,1,1],[496233,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_storm_spirit_overload_debuff");
   const status=statuses[0].find(s=>s.skill==="storm_spirit_overload" && s.kind==="modifier_storm_spirit_overload_debuff" && s.from===495.433);
   assert.ok(status);
   const interval={"from":495.433,"end":496.233,"target":0,"expectedEnd":496.233,"kind":"modifier_storm_spirit_overload_debuff","skill":"storm_spirit_overload","mask":15,"flags":0,"removed":496.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_storm_spirit_overload_debuff","skill":"storm_spirit_overload","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_static_remnant','areas',{"at":28467,"views":[[28466,0,0,0],[28467,1,1,1],[28741,1,1,1],[28742,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="storm_spirit_static_remnant" && r.cast===13 && r.owner===2344694);
   const expected={"key":"storm_spirit_static_remnant","actor":7,"cast":13,"owner":2344694,"point":[15877.734,15873.602],"radius":300,"impact":true,"from":28467,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_ball_lightning','hits',{"at":407700,"views":[[407699,0,0,0],[407700,1,1,1],[408059,1,1,1],[408060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="storm_spirit_ball_lightning" && r.at===407700 && r.actor===7 && r.target===3);
   const expected={"key":"storm_spirit_ball_lightning","actor":7,"at":407700,"target":3,"point":[11487,21491],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11488,21491]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_electric_vortex','casts',{"at":610767,"views":[[610766,0,0,0],[610767,1,1,1],[611526,1,1,1],[611527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="storm_spirit_electric_vortex" && r.cast===694 && r.actor===7);
   const expected={"key":"storm_spirit_electric_vortex","item":false,"actor":7,"point":[16089,16287],"aim":null,"origin":[16089,16287],"at":610767,"cast":694,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16090,16287]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['storm_spirit_static_remnant','hits',{"at":28467,"views":[[28466,0,0,0],[28467,1,1,1],[28826,1,1,1],[28827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="storm_spirit_static_remnant" && r.at===28467 && r.actor===7 && r.target===1);
   const expected={"key":"storm_spirit_static_remnant","actor":7,"at":28467,"target":1,"point":[16107,15934],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16108,15934]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
