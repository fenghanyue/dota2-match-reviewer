// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165841397':[
  ['slardar_amplify_damage','areas',{"at":454267,"views":[[454266,0,0,0],[454267,1,1,1],[461799,1,1,1],[461800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="slardar_amplify_damage" && r.cast===368 && r.owner===14272255);
   const expected={"key":"slardar_amplify_damage","actor":5,"cast":368,"owner":14272255,"point":[22680.969,12858],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":7000,"from":454267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_amplify_damage','badges',{"at":939067,"views":[[939066,0,0,0],[939067,1,1,1],[951632,1,1,1],[951633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_slardar_amplify_damage");
   const status=statuses[0].find(s=>s.skill==="slardar_amplify_damage" && s.kind==="modifier_slardar_amplify_damage" && s.from===939.067);
   assert.ok(status);
   const interval={"from":939.067,"end":951.633,"target":0,"expectedEnd":957.067,"kind":"modifier_slardar_amplify_damage","skill":"slardar_amplify_damage","mask":15,"flags":0,"removed":951.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slardar_amplify_damage","skill":"slardar_amplify_damage","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_bash','badges',{"at":944600,"views":[[944599,0,0,0],[944600,1,1,1],[945599,1,1,1],[945600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_bashed");
   const status=statuses[0].find(s=>s.skill==="slardar_bash" && s.kind==="modifier_bashed" && s.from===944.6);
   assert.ok(status);
   const interval={"from":944.6,"end":945.6,"target":0,"expectedEnd":945.6,"kind":"modifier_bashed","skill":"slardar_bash","mask":15,"flags":0,"removed":945.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_bashed","skill":"slardar_bash","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_seaborn_sentinel','badges',{"at":43700,"views":[[43699,0,0,0],[43700,1,1,1],[51199,1,1,1],[51200,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_slardar_seaborn_sentinel_river");
   const status=statuses[5].find(s=>s.skill==="slardar_seaborn_sentinel" && s.kind==="modifier_slardar_seaborn_sentinel_river" && s.from===43.7);
   assert.ok(status);
   const interval={"from":43.7,"end":51.2,"target":5,"expectedEnd":null,"kind":"modifier_slardar_seaborn_sentinel_river","skill":"slardar_seaborn_sentinel","mask":15,"flags":0,"removed":51.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slardar_seaborn_sentinel_river","skill":"slardar_seaborn_sentinel","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_slithereen_crush','areas',{"at":43700,"views":[[43699,0,0,0],[43700,1,1,1],[50732,1,1,1],[50733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="slardar_slithereen_crush" && r.cast===9 && r.owner===7325438);
   const expected={"key":"slardar_slithereen_crush","actor":5,"cast":9,"owner":7325438,"point":[22532.375,11537.75],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":7000,"from":43700};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_slithereen_crush','badges',{"at":938500,"views":[[938499,0,0,0],[938500,1,1,1],[939299,1,1,1],[939300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="slardar_slithereen_crush" && s.kind==="modifier_stunned" && s.from===938.5);
   assert.ok(status);
   const interval={"from":938.5,"end":939.3,"target":0,"expectedEnd":939.3,"kind":"modifier_stunned","skill":"slardar_slithereen_crush","mask":15,"flags":0,"removed":939.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"slardar_slithereen_crush","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_sprint','badges',{"at":310500,"views":[[310499,0,0,0],[310500,1,0,1],[320499,1,0,1],[320500,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_slardar_sprint");
   const status=statuses[5].find(s=>s.skill==="slardar_sprint" && s.kind==="modifier_slardar_sprint" && s.from===310.5);
   assert.ok(status);
   const interval={"from":310.5,"end":320.5,"target":5,"expectedEnd":320.5,"kind":"modifier_slardar_sprint","skill":"slardar_sprint","mask":10,"flags":0,"removed":320.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_slardar_sprint","skill":"slardar_sprint","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_amplify_damage','casts',{"at":454267,"views":[[454266,0,0,0],[454267,1,1,1],[455026,1,1,1],[455027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="slardar_amplify_damage" && r.cast===368 && r.actor===5);
   const expected={"key":"slardar_amplify_damage","item":false,"actor":5,"point":[22870,13459],"aim":[22669,12858],"origin":[22870,13459],"at":454267,"cast":368,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22871,13459]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_slithereen_crush','casts',{"at":43700,"views":[[43699,0,0,0],[43700,1,1,1],[44459,1,1,1],[44460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="slardar_slithereen_crush" && r.cast===9 && r.actor===5);
   const expected={"key":"slardar_slithereen_crush","item":false,"actor":5,"point":[22532,11538],"aim":null,"origin":[22532,11538],"at":43700,"cast":9,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22533,11538]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['slardar_slithereen_crush','hits',{"at":141300,"views":[[141299,0,0,0],[141300,1,1,1],[141659,1,1,1],[141660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="slardar_slithereen_crush" && r.at===141300 && r.actor===5 && r.target===3);
   const expected={"key":"slardar_slithereen_crush","actor":5,"at":141300,"target":3,"point":[22154,10652],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22155,10652]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
