// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['ancient_apparition_bone_chill','badges',{"at":310800,"views":[[310799,0,0,0],[310800,1,1,1],[314799,1,0,0],[314800,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ancient_apparition_bone_chill_debuff");
   const status=statuses[5].find(s=>s.skill==="ancient_apparition_bone_chill" && s.kind==="modifier_ancient_apparition_bone_chill_debuff" && s.from===310.8);
   assert.ok(status);
   const interval={"from":310.8,"end":314.8,"target":5,"expectedEnd":314.8,"kind":"modifier_ancient_apparition_bone_chill_debuff","skill":"ancient_apparition_bone_chill","mask":15,"flags":0,"removed":314.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ancient_apparition_bone_chill_debuff","skill":"ancient_apparition_bone_chill","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_chilling_touch','badges',{"at":310800,"views":[[310799,0,0,0],[310800,1,1,1],[311599,1,1,1],[311600,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_chilling_touch_super_slow");
   const status=statuses[5].find(s=>s.skill==="ancient_apparition_chilling_touch" && s.kind==="modifier_chilling_touch_super_slow" && s.from===310.8);
   assert.ok(status);
   const interval={"from":310.8,"end":311.6,"target":5,"expectedEnd":311.6,"kind":"modifier_chilling_touch_super_slow","skill":"ancient_apparition_chilling_touch","mask":15,"flags":0,"removed":311.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_chilling_touch_super_slow","skill":"ancient_apparition_chilling_touch","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_cold_feet','badges',{"at":664267,"views":[[664266,0,0,0],[664267,1,1,1],[667099,1,1,1],[667100,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_cold_feet");
   const status=statuses[5].find(s=>s.skill==="ancient_apparition_cold_feet" && s.kind==="modifier_cold_feet" && s.from===664.267);
   assert.ok(status);
   const interval={"from":664.267,"end":667.1,"target":5,"expectedEnd":null,"kind":"modifier_cold_feet","skill":"ancient_apparition_cold_feet","mask":15,"flags":0,"removed":667.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_cold_feet","skill":"ancient_apparition_cold_feet","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_blast','badges',{"at":826967,"views":[[826966,0,0,0],[826967,1,1,1],[836966,1,0,1],[836967,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_ice_blast");
   const status=statuses[6].find(s=>s.skill==="ancient_apparition_ice_blast" && s.kind==="modifier_ice_blast" && s.from===826.967);
   assert.ok(status);
   const interval={"from":826.967,"end":836.967,"target":6,"expectedEnd":836.967,"kind":"modifier_ice_blast","skill":"ancient_apparition_ice_blast","mask":15,"flags":0,"removed":837.167};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ice_blast","skill":"ancient_apparition_ice_blast","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_blast','flights',{"at":660067,"views":[[659666,0,0,0],[659667,1,0,0],[660067,1,0,0],[660466,1,0,0],[660467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ancient_apparition_ice_blast" && r.cast===608 && r.handle===4721);
   const expected={"key":"ancient_apparition_ice_blast","actor":1,"target":-1,"attack":false,"head":[10169.13856,19017.66212],"tail":[10422.855424,18762.264848],"cast":608,"handle":4721,"from":659667,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:4722}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_vortex','areas',{"at":520133,"views":[[520132,0,0,0],[520133,1,1,0],[526132,1,1,0],[526133,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="ancient_apparition_ice_vortex" && r.cast===433 && r.owner===9718529);
   const expected={"key":"ancient_apparition_ice_vortex","actor":1,"cast":433,"owner":9718529,"point":[10300.308,21704.922],"radius":275,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0.033,"normal":6000,"from":520100};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:276}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_vortex','badges',{"at":1377700,"views":[[1377699,0,0,0],[1377700,1,1,0],[1380232,1,1,0],[1380233,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ice_vortex");
   const status=statuses[5].find(s=>s.skill==="ancient_apparition_ice_vortex" && s.kind==="modifier_ice_vortex" && s.from===1377.7 && s.auraSerial===43604);
   assert.ok(status);
   const interval={"from":1377.7,"end":1380.233,"target":5,"expectedEnd":1378.2,"kind":"modifier_ice_vortex","skill":"ancient_apparition_ice_vortex","mask":15,"flags":8,"removed":1380.233,"auraSerial":43604};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ice_vortex","skill":"ancient_apparition_ice_vortex","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_blast','casts',{"at":659667,"views":[[659666,0,0,0],[659667,1,1,1],[660426,1,1,0],[660427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ancient_apparition_ice_blast" && r.cast===608 && r.actor===1);
   const expected={"key":"ancient_apparition_ice_blast","item":false,"actor":1,"point":[10592,18592],"aim":null,"origin":[10592,18592],"at":659667,"cast":608,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10593,18592]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_blast','hits',{"at":662500,"views":[[662499,0,0,0],[662500,1,1,1],[662859,1,1,1],[662860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ancient_apparition_ice_blast" && r.at===662500 && r.actor===1 && r.target===7);
   const expected={"key":"ancient_apparition_ice_blast","actor":1,"at":662500,"target":7,"point":[10274,19497],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10275,19497]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_vortex','casts',{"at":520100,"views":[[520099,0,0,0],[520100,1,1,1],[520859,1,1,1],[520860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ancient_apparition_ice_vortex" && r.cast===433 && r.actor===1);
   const expected={"key":"ancient_apparition_ice_vortex","item":false,"actor":1,"point":[10292,20604],"aim":null,"origin":[10292,20604],"at":520100,"cast":433,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10293,20604]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ancient_apparition_ice_vortex','hits',{"at":521100,"views":[[521099,0,0,0],[521100,1,1,1],[521459,1,1,0],[521460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ancient_apparition_ice_vortex" && r.at===521100 && r.actor===1 && r.target===7);
   const expected={"key":"ancient_apparition_ice_vortex","actor":1,"at":521100,"target":7,"point":[10625,21654],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10626,21654]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
