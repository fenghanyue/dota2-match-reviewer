// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['sniper_assassinate','flights',{"at":362117,"views":[[361866,0,0,0],[361867,1,0,1],[362117,1,0,1],[362366,1,0,1],[362367,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="sniper_assassinate" && r.cast===309 && r.handle===1073744241);
   const expected={"key":"sniper_assassinate","actor":7,"target":3,"attack":false,"head":[10635.5,18995.5],"tail":[10780.7,19421.2],"cast":309,"handle":1073744241,"from":361867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073744242}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_headshot','badges',{"at":183133,"views":[[183132,0,0,0],[183133,1,1,1],[183332,1,1,1],[183333,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_sniper_headshot_slow");
   const status=statuses[0].find(s=>s.skill==="sniper_headshot" && s.kind==="modifier_sniper_headshot_slow" && s.from===183.133);
   assert.ok(status);
   const interval={"from":183.133,"end":183.333,"target":0,"expectedEnd":183.333,"kind":"modifier_sniper_headshot_slow","skill":"sniper_headshot","mask":15,"flags":0,"removed":183.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sniper_headshot_slow","skill":"sniper_headshot","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_shrapnel','areas',{"at":25267,"views":[[24066,1,0,1],[24067,1,0,1],[25267,1,0,1],[35332,1,0,1],[35333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="sniper_shrapnel" && r.cast===14 && r.owner===13911834);
   const expected={"key":"sniper_shrapnel","actor":7,"cast":14,"owner":13911834,"point":[16249.097,16135.521],"radius":400,"warning":false,"shape":0,"unit":false,"unitKey":null,"remaining":10066,"axis":null,"phase":1.234,"normal":11300,"from":24033};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_shrapnel','badges',{"at":56967,"views":[[56966,0,0,0],[56967,1,1,0],[58466,1,1,0],[58467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_sniper_shrapnel_slow");
   const status=statuses[0].find(s=>s.skill==="sniper_shrapnel" && s.kind==="modifier_sniper_shrapnel_slow" && s.from===56.967);
   assert.ok(status);
   const interval={"from":56.967,"end":58.467,"target":0,"expectedEnd":57.016999999999996,"kind":"modifier_sniper_shrapnel_slow","skill":"sniper_shrapnel","mask":15,"flags":8,"removed":58.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sniper_shrapnel_slow","skill":"sniper_shrapnel","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_take_aim','badges',{"at":510100,"views":[[510099,0,0,0],[510100,1,0,1],[513099,1,0,1],[513100,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_sniper_take_aim_bonus");
   const status=statuses[7].find(s=>s.skill==="sniper_take_aim" && s.kind==="modifier_sniper_take_aim_bonus" && s.from===510.1);
   assert.ok(status);
   const interval={"from":510.1,"end":513.1,"target":7,"expectedEnd":513.1,"kind":"modifier_sniper_take_aim_bonus","skill":"sniper_take_aim","mask":10,"flags":0,"removed":513.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_sniper_take_aim_bonus","skill":"sniper_take_aim","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_assassinate','casts',{"at":361867,"views":[[361866,0,0,0],[361867,1,1,1],[362626,1,1,1],[362627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sniper_assassinate" && r.cast===309 && r.actor===7);
   const expected={"key":"sniper_assassinate","item":false,"actor":7,"point":[10843,19585],"aim":null,"origin":[10843,19585],"at":361867,"cast":309,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10844,19585]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_assassinate','hits',{"at":362367,"views":[[362366,0,0,0],[362367,1,1,1],[362726,1,1,0],[362727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="sniper_assassinate" && r.at===362367 && r.actor===7 && r.target===3);
   const expected={"key":"sniper_assassinate","actor":7,"at":362367,"target":3,"cast":309,"point":[10504,18277],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10505,18277]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_shrapnel','casts',{"at":24033,"views":[[24032,0,0,0],[24033,1,1,1],[24792,1,1,1],[24793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sniper_shrapnel" && r.cast===14 && r.actor===7);
   const expected={"key":"sniper_shrapnel","item":false,"actor":7,"point":[16554.537313432837,16551.059701492537],"aim":null,"origin":[16552,16547],"at":24033,"cast":14,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16553,16547]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_shrapnel','hits',{"at":56967,"views":[[56966,0,0,0],[56967,1,1,0],[57326,1,1,0],[57327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="sniper_shrapnel" && r.at===56967 && r.actor===7 && r.target===0);
   const expected={"key":"sniper_shrapnel","actor":7,"at":56967,"target":0,"point":[15478,15849],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15479,15849]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9165539324':[
  ['sniper_concussive_grenade','areas',{"at":4129100,"views":[[4129099,0,0,0],[4129100,1,0,1],[4129374,1,0,1],[4129375,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="sniper_concussive_grenade" && r.cast===3885 && r.owner===0);
   const expected={"key":"sniper_concussive_grenade","actor":6,"cast":3885,"owner":0,"point":[20787.941,21117.291],"radius":375,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:376}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_concussive_grenade','moves',{"at":4129467,"views":[[4129099,0,0,0],[4129100,1,1,1],[4129466,1,1,1],[4129467,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="sniper_concussive_grenade" && r.cast===3885 && r.actor===6);
   const expected={"key":"sniper_concussive_grenade","cast":3885,"origin":[20808,21041],"dest":[20919,20620],"actor":6,"ended":true,"handle":9618943,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[20809,21041]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['sniper_concussive_grenade','casts',{"at":4129100,"views":[[4129099,0,0,0],[4129100,1,1,1],[4129859,1,1,1],[4129860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="sniper_concussive_grenade" && r.cast===3885 && r.actor===6);
   const expected={"key":"sniper_concussive_grenade","item":false,"actor":6,"point":[20817.850746268658,21003.567164179105],"aim":null,"origin":[20808,21041],"at":4129100,"cast":3885,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20809,21041]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399965':[
  ['sniper_concussive_grenade','flights',{"at":1364683,"views":[[1364632,0,0,0],[1364633,1,0,1],[1364683,1,0,1],[1364732,1,0,1],[1364733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="sniper_concussive_grenade" && r.cast===1561 && r.handle===9558);
   const expected={"key":"sniper_concussive_grenade","actor":8,"target":-1,"attack":false,"head":[16205.84408,21766.614445],"tail":[16125.43,21670.914],"cast":1561,"handle":9558,"from":1364633,"targetHandle":0,"origin":[16125.43,21670.914]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:9559}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['sniper_concussive_grenade','hits',{"at":1086767,"views":[[1086766,0,0,0],[1086767,1,0,1],[1087126,1,0,0],[1087127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="sniper_concussive_grenade" && r.at===1086767 && r.actor===5 && r.target===2);
   const expected={"key":"sniper_concussive_grenade","actor":5,"at":1086767,"target":2,"point":[20714,14905],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20715,14905]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
