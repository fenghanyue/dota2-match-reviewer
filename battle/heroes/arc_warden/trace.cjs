// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9169499873':[
  ['arc_warden_flux','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_arc_warden_flux");
   const status=statuses[0].find(s=>s.skill==="arc_warden_flux" && s.kind==="modifier_arc_warden_flux" && s.from===503.867);
   assert.ok(status);
   const interval={"from":503.867,"end":506.267,"target":0,"expectedEnd":509.867,"kind":"modifier_arc_warden_flux","skill":"arc_warden_flux","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_flux","skill":"arc_warden_flux","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(503867);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[503866,0,0,0],[503867,1,0,1],[506266,1,0,1],[506267,1,1,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_magnetic_field','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="arc_warden_magnetic_field" && r.cast===1863 && r.owner===6179767);
   const expected={"key":"arc_warden_magnetic_field","actor":5,"cast":1863,"owner":6179767,"point":[15665.5625,16063.8125],"radius":300,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":4000,"from":782200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(782200);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   const views=[[782199,0,0,0],[782200,1,1,1],[786199,1,1,1],[786200,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_magnetic_field','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_arc_warden_magnetic_field_evasion");
   const status=statuses[0].find(s=>s.skill==="arc_warden_magnetic_field" && s.kind==="modifier_arc_warden_magnetic_field_evasion" && s.from===2056.067);
   assert.ok(status);
   const interval={"from":2056.067,"end":2056.167,"target":0,"expectedEnd":2056.167,"kind":"modifier_arc_warden_magnetic_field_evasion","skill":"arc_warden_magnetic_field","mask":15,"flags":8,"removed":2059.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_magnetic_field_evasion","skill":"arc_warden_magnetic_field","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2056067);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2056066,0,0,0],[2056067,1,0,1],[2056166,1,0,1],[2056167,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_runic_infusion','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(5,ms/1000,side).filter(r=>r.key==="arc_warden_runic_infusion");
   const expected={"key":"arc_warden_runic_infusion"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(382000);
   assert.ok(innate);
   verify(innate);
   const first={"serial":328,"at":382,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[381999,1,0,1],[382000,1,0,1],[574799,1,0,1],[574800,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="arc_warden_spark_wraith" && r.cast===38 && r.owner===14600008);
   const expected={"key":"arc_warden_spark_wraith","actor":5,"cast":38,"owner":14600008,"point":[16198.25,16262.9375],"radius":375,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":17500,"from":37000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(37000);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:376}),assert.AssertionError);
   const views=[[36999,0,0,0],[37000,1,1,1],[54466,1,1,1],[54467,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_arc_warden_spark_wraith_purge");
   const status=statuses[0].find(s=>s.skill==="arc_warden_spark_wraith" && s.kind==="modifier_arc_warden_spark_wraith_purge" && s.from===492.8);
   assert.ok(status);
   const interval={"from":492.8,"end":493.7,"target":0,"expectedEnd":493.7,"kind":"modifier_arc_warden_spark_wraith_purge","skill":"arc_warden_spark_wraith","mask":15,"flags":0,"removed":493.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_spark_wraith_purge","skill":"arc_warden_spark_wraith","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(492800);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[492799,0,0,0],[492800,1,0,1],[493699,1,0,1],[493700,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="arc_warden_spark_wraith" && r.cast===271 && r.handle===1073742502);
   const expected={"key":"arc_warden_spark_wraith","actor":5,"target":-1,"attack":false,"head":[15873,15898],"tail":[15839,15813],"cast":271,"handle":1073742502,"from":119333,"targetHandle":13895915};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(119500);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742503}),assert.AssertionError);
   const views=[[119332,0,0,0],[119333,1,0,0],[119500,1,0,0],[119666,1,0,0],[119667,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_tempest_double','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_arc_warden_tempest_double_debuff");
   const status=statuses[5].find(s=>s.skill==="arc_warden_tempest_double" && s.kind==="modifier_arc_warden_tempest_double_debuff" && s.from===335.867);
   assert.ok(status);
   const interval={"from":335.867,"end":351.9,"target":5,"expectedEnd":353.867,"kind":"modifier_arc_warden_tempest_double_debuff","skill":"arc_warden_tempest_double","mask":15,"flags":0,"removed":351.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_tempest_double_debuff","skill":"arc_warden_tempest_double","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(335867);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[335866,0,0,0],[335867,1,1,1],[351899,1,0,1],[351900,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
