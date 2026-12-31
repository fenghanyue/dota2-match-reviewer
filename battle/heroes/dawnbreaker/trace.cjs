// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166399965':[
  ['dawnbreaker_celestial_hammer','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="dawnbreaker_celestial_hammer" && r.cast===38 && r.owner===9848914);
   const expected={"key":"dawnbreaker_celestial_hammer","actor":1,"cast":38,"owner":9848914,"point":[12397.0625,22034.75],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":2000,"from":98067};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(98067);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[98066,0,0,0],[98067,1,1,1],[98132,1,1,1],[98133,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dawnbreaker_celestial_hammer','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_dawnbreaker_converge");
   const status=statuses[0].find(s=>s.skill==="dawnbreaker_celestial_hammer" && s.kind==="modifier_dawnbreaker_converge" && s.from===960.767 && s.auraSerial===28473);
   assert.ok(status);
   const interval={"from":960.767,"end":962.833,"target":0,"expectedEnd":961.767,"kind":"modifier_dawnbreaker_converge","skill":"dawnbreaker_celestial_hammer","mask":15,"flags":8,"removed":962.833,"auraSerial":28473};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dawnbreaker_converge","skill":"dawnbreaker_celestial_hammer","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(960767);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[960766,0,0,0],[960767,1,1,1],[962832,1,1,0],[962833,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dawnbreaker_fire_wreath','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_dawnbreaker_fire_wreath_caster");
   const status=statuses[1].find(s=>s.skill==="dawnbreaker_fire_wreath" && s.kind==="modifier_dawnbreaker_fire_wreath_caster" && s.from===98.7);
   assert.ok(status);
   const interval={"from":98.7,"end":99.833,"target":1,"expectedEnd":null,"kind":"modifier_dawnbreaker_fire_wreath_caster","skill":"dawnbreaker_fire_wreath","mask":15,"flags":16,"removed":99.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dawnbreaker_fire_wreath_caster","skill":"dawnbreaker_fire_wreath","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(98700);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[98699,0,0,0],[98700,1,1,1],[99832,1,1,1],[99833,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dawnbreaker_luminosity','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_dawnbreaker_luminosity_attack_buff");
   const status=statuses[1].find(s=>s.skill==="dawnbreaker_luminosity" && s.kind==="modifier_dawnbreaker_luminosity_attack_buff" && s.from===271.033);
   assert.ok(status);
   const interval={"from":271.033,"end":275.833,"target":1,"expectedEnd":null,"kind":"modifier_dawnbreaker_luminosity_attack_buff","skill":"dawnbreaker_luminosity","mask":15,"flags":0,"removed":275.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dawnbreaker_luminosity_attack_buff","skill":"dawnbreaker_luminosity","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(271033);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[271032,0,0,0],[271033,1,1,1],[275832,1,1,1],[275833,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dawnbreaker_solar_guardian','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="dawnbreaker_solar_guardian" && r.cast===563 && r.owner===4769848);
   const expected={"key":"dawnbreaker_solar_guardian","actor":1,"cast":563,"owner":4769848,"point":[18443.406,10033.625],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":2500,"from":633267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(633267);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[633266,0,0,0],[633267,1,1,0],[635732,1,1,0],[635733,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dawnbreaker_solar_guardian','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_dawnbreaker_solar_guardian_disable");
   const status=statuses[1].find(s=>s.skill==="dawnbreaker_solar_guardian" && s.kind==="modifier_dawnbreaker_solar_guardian_disable" && s.from===633.267);
   assert.ok(status);
   const interval={"from":633.267,"end":635.767,"target":1,"expectedEnd":635.767,"kind":"modifier_dawnbreaker_solar_guardian_disable","skill":"dawnbreaker_solar_guardian","mask":5,"flags":0,"removed":635.767};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dawnbreaker_solar_guardian_disable","skill":"dawnbreaker_solar_guardian","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(633267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[633266,0,0,0],[633267,1,1,0],[635766,1,1,0],[635767,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dawnbreaker_solar_guardian','channels',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="dawnbreaker_solar_guardian" && r.cast===563);
   const expected={"key":"dawnbreaker_solar_guardian","actor":1,"cast":563,"dest":null,"elapsed":833,"normal":1700};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(634100);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:834}),assert.AssertionError);
   const views=[[633266,0,0,0],[633267,1,1,0],[634100,1,1,0],[634932,1,1,0],[634933,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
