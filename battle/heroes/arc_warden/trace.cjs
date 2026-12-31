// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166249995':[
  ['arc_warden_magnetic_field','casts',{"at":594367,"views":[[594366,0,0,0],[594367,1,1,1],[595126,1,1,1],[595127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="arc_warden_magnetic_field" && r.cast===551 && r.actor===6);
   const expected={"key":"arc_warden_magnetic_field","item":false,"actor":6,"point":[13979,16196],"aim":null,"origin":[13979,16196],"at":594367,"cast":551,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13980,16196]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','casts',{"at":43000,"views":[[42999,0,0,0],[43000,1,1,1],[43759,1,1,1],[43760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="arc_warden_spark_wraith" && r.cast===17 && r.actor===6);
   const expected={"key":"arc_warden_spark_wraith","item":false,"actor":6,"point":[16343,16262],"aim":null,"origin":[16343,16262],"at":43000,"cast":17,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16344,16262]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','hits',{"at":44867,"views":[[44866,0,0,0],[44867,1,1,1],[45226,1,1,1],[45227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="arc_warden_spark_wraith" && r.at===44867 && r.actor===6 && r.target===3);
   const expected={"key":"arc_warden_spark_wraith","actor":6,"at":44867,"target":3,"point":[15478,15765],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15479,15765]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_tempest_double','casts',{"at":451833,"views":[[451832,0,0,0],[451833,1,1,1],[452592,1,1,1],[452593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="arc_warden_tempest_double" && r.cast===380 && r.actor===6);
   const expected={"key":"arc_warden_tempest_double","item":false,"actor":6,"point":[16320,16701],"aim":null,"origin":[16320,16701],"at":451833,"cast":380,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16321,16701]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_tempest_double','hits',{"at":451833,"views":[[451832,0,0,0],[451833,1,1,1],[452192,1,1,1],[452193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="arc_warden_tempest_double" && r.at===451833 && r.actor===6 && r.target===6);
   const expected={"key":"arc_warden_tempest_double","actor":6,"at":451833,"target":6,"point":[16320,16701],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16321,16701]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['arc_warden_flux','badges',{"at":503867,"views":[[503866,0,0,0],[503867,1,0,1],[506266,1,0,1],[506267,1,1,1]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_arc_warden_flux");
   const status=statuses[0].find(s=>s.skill==="arc_warden_flux" && s.kind==="modifier_arc_warden_flux" && s.from===503.867);
   assert.ok(status);
   const interval={"from":503.867,"end":506.267,"target":0,"expectedEnd":509.867,"kind":"modifier_arc_warden_flux","skill":"arc_warden_flux","mask":15,"flags":0};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_flux","skill":"arc_warden_flux","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_magnetic_field','areas',{"at":782200,"views":[[782199,0,0,0],[782200,1,1,1],[786199,1,1,1],[786200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="arc_warden_magnetic_field" && r.cast===1863 && r.owner===6179767);
   const expected={"key":"arc_warden_magnetic_field","actor":5,"cast":1863,"owner":6179767,"point":[15665.5625,16063.8125],"radius":300,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":4000,"from":782200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:301}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_magnetic_field','badges',{"at":2056067,"views":[[2056066,0,0,0],[2056067,1,0,1],[2056166,1,0,1],[2056167,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_arc_warden_magnetic_field_evasion");
   const status=statuses[0].find(s=>s.skill==="arc_warden_magnetic_field" && s.kind==="modifier_arc_warden_magnetic_field_evasion" && s.from===2056.067);
   assert.ok(status);
   const interval={"from":2056.067,"end":2056.167,"target":0,"expectedEnd":2056.167,"kind":"modifier_arc_warden_magnetic_field_evasion","skill":"arc_warden_magnetic_field","mask":15,"flags":8,"removed":2059.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_magnetic_field_evasion","skill":"arc_warden_magnetic_field","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_runic_infusion','innates',{"at":382000,"views":[[381999,1,0,1],[382000,1,0,1],[574799,1,0,1],[574800,1,0,1]],"slot":5},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(5,ms/1000,side).filter(r=>r.key==="arc_warden_runic_infusion");
   const expected={"key":"arc_warden_runic_infusion"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":328,"at":382,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','areas',{"at":37000,"views":[[36999,0,0,0],[37000,1,1,1],[54466,1,1,1],[54467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="arc_warden_spark_wraith" && r.cast===38 && r.owner===14600008);
   const expected={"key":"arc_warden_spark_wraith","actor":5,"cast":38,"owner":14600008,"point":[16198.25,16262.9375],"radius":375,"warning":true,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":17500,"from":37000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:376}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','badges',{"at":492800,"views":[[492799,0,0,0],[492800,1,0,1],[493699,1,0,1],[493700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_arc_warden_spark_wraith_purge");
   const status=statuses[0].find(s=>s.skill==="arc_warden_spark_wraith" && s.kind==="modifier_arc_warden_spark_wraith_purge" && s.from===492.8);
   assert.ok(status);
   const interval={"from":492.8,"end":493.7,"target":0,"expectedEnd":493.7,"kind":"modifier_arc_warden_spark_wraith_purge","skill":"arc_warden_spark_wraith","mask":15,"flags":0,"removed":493.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_spark_wraith_purge","skill":"arc_warden_spark_wraith","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_spark_wraith','flights',{"at":119500,"views":[[119332,0,0,0],[119333,1,0,0],[119500,1,0,0],[119666,1,0,0],[119667,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="arc_warden_spark_wraith" && r.cast===271 && r.handle===1073742502);
   const expected={"key":"arc_warden_spark_wraith","actor":5,"target":-1,"attack":false,"head":[15873,15898],"tail":[15839,15813],"cast":271,"handle":1073742502,"from":119333,"targetHandle":13895915};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742503}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['arc_warden_tempest_double','badges',{"at":335867,"views":[[335866,0,0,0],[335867,1,1,1],[351899,1,0,1],[351900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_arc_warden_tempest_double_debuff");
   const status=statuses[5].find(s=>s.skill==="arc_warden_tempest_double" && s.kind==="modifier_arc_warden_tempest_double_debuff" && s.from===335.867);
   assert.ok(status);
   const interval={"from":335.867,"end":351.9,"target":5,"expectedEnd":353.867,"kind":"modifier_arc_warden_tempest_double_debuff","skill":"arc_warden_tempest_double","mask":15,"flags":0,"removed":351.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_arc_warden_tempest_double_debuff","skill":"arc_warden_tempest_double","rank":5,"benefit":null};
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
