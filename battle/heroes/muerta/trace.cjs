// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679734':[
  ['muerta_dead_shot','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_muerta_dead_shot_fear");
   const status=statuses[0].find(s=>s.skill==="muerta_dead_shot" && s.kind==="modifier_muerta_dead_shot_fear" && s.from===1416.833);
   assert.ok(status);
   const interval={"from":1416.833,"end":1418.1,"target":0,"expectedEnd":1418.083,"kind":"modifier_muerta_dead_shot_fear","skill":"muerta_dead_shot","mask":15,"flags":4,"removed":1418.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_dead_shot_fear","skill":"muerta_dead_shot","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(1416833);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[1416832,0,0,0],[1416833,1,0,1],[1418099,1,0,0],[1418100,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_dead_shot','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="muerta_dead_shot" && r.cast===33 && r.handle===200);
   const expected={"key":"muerta_dead_shot","actor":7,"target":-1,"attack":false,"head":[9879.392464,20795.0383206],"tail":[9962.44,20897.64],"cast":33,"handle":200,"from":56467,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(56533);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:201}),assert.AssertionError);
   const views=[[56466,0,0,0],[56467,1,0,0],[56533,1,0,0],[56599,1,0,0],[56600,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_gunslinger','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_muerta_gunslinger");
   const status=statuses[7].find(s=>s.skill==="muerta_gunslinger" && s.kind==="modifier_muerta_gunslinger" && s.from===111.633);
   assert.ok(status);
   const interval={"from":111.633,"end":112.033,"target":7,"expectedEnd":null,"kind":"modifier_muerta_gunslinger","skill":"muerta_gunslinger","mask":10,"flags":0,"removed":112.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_gunslinger","skill":"muerta_gunslinger","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(111633);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[111632,0,0,0],[111633,1,0,1],[112032,1,0,1],[112033,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_pierce_the_veil','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_muerta_pierce_the_veil_buff");
   const status=statuses[7].find(s=>s.skill==="muerta_pierce_the_veil" && s.kind==="modifier_muerta_pierce_the_veil_buff" && s.from===655.267);
   assert.ok(status);
   const interval={"from":655.267,"end":663.367,"target":7,"expectedEnd":663.6170000000001,"kind":"modifier_muerta_pierce_the_veil_buff","skill":"muerta_pierce_the_veil","mask":15,"flags":0,"removed":663.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_pierce_the_veil_buff","skill":"muerta_pierce_the_veil","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(655267);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[655266,0,0,0],[655267,1,1,1],[663366,1,1,1],[663367,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_supernatural','innates',({innates})=>{
   const rows=(ms,side='all')=>innates(7,ms/1000,side).filter(r=>r.key==="muerta_supernatural");
   const expected={"key":"muerta_supernatural"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(654600);
   assert.ok(innate);
   verify(innate);
   const first={"serial":367,"at":654.6,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   const views=[[654599,1,0,1],[654600,1,0,1],[780799,1,0,1],[780800,1,0,1]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_the_calling','areas',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="muerta_the_calling" && r.cast===604 && r.owner===5802780);
   const expected={"key":"muerta_the_calling","actor":7,"cast":604,"owner":5802780,"point":[9942,18517.312],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_muerta_revenant","axis":null,"phase":0,"normal":-1000,"from":657833};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(657833);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   const views=[[657832,0,0,0],[657833,1,1,1],[662866,1,1,1],[662867,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_the_calling','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_muerta_the_calling_aura_slow");
   const status=statuses[0].find(s=>s.skill==="muerta_the_calling" && s.kind==="modifier_muerta_the_calling_aura_slow" && s.from===657.833 && s.auraSerial===17712);
   assert.ok(status);
   const interval={"from":657.833,"end":663.333,"target":0,"expectedEnd":658.333,"kind":"modifier_muerta_the_calling_aura_slow","skill":"muerta_the_calling","mask":15,"flags":8,"removed":663.333,"auraSerial":17712};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_the_calling_aura_slow","skill":"muerta_the_calling","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(657833);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[657832,0,0,0],[657833,1,1,1],[663332,1,1,1],[663333,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_dead_shot','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="muerta_dead_shot" && r.cast===33 && r.actor===7);
   const expected={"key":"muerta_dead_shot","item":false,"actor":7,"point":[10054,20998],"aim":null,"origin":[10054,20998],"at":56433,"cast":33,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(56433);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10055,20998]}),assert.AssertionError);
   const views=[[56432,0,0,0],[56433,1,1,1],[57192,1,1,1],[57193,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_dead_shot','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="muerta_dead_shot" && r.at===84667 && r.actor===7 && r.target===2);
   const expected={"key":"muerta_dead_shot","actor":7,"at":84667,"target":2,"point":[10301,21157],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(84667);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10302,21157]}),assert.AssertionError);
   const views=[[84666,0,0,0],[84667,1,1,1],[85026,1,1,1],[85027,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_gunslinger','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="muerta_gunslinger" && r.cast===60 && r.actor===7);
   const expected={"key":"muerta_gunslinger","item":false,"actor":7,"point":[10820,21780],"aim":null,"origin":[10820,21780],"at":111467,"cast":60,"toggle":16,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(111467);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10821,21780]}),assert.AssertionError);
   const views=[[111466,0,0,0],[111467,1,0,1],[112226,1,0,1],[112227,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_gunslinger','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="muerta_gunslinger" && r.at===220633 && r.actor===7 && r.target===2);
   const expected={"key":"muerta_gunslinger","actor":7,"at":220633,"target":2,"point":[10212,20966],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(220633);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10213,20966]}),assert.AssertionError);
   const views=[[220632,0,0,0],[220633,1,1,1],[220992,1,1,1],[220993,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_the_calling','casts',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="muerta_the_calling" && r.cast===604 && r.actor===7);
   const expected={"key":"muerta_the_calling","item":false,"actor":7,"point":[9865,19355],"aim":null,"origin":[9865,19355],"at":657833,"cast":604,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(657833);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9866,19355]}),assert.AssertionError);
   const views=[[657832,0,0,0],[657833,1,1,1],[658592,1,1,1],[658593,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_the_calling','hits',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="muerta_the_calling" && r.at===1016200 && r.actor===7 && r.target===3);
   const expected={"key":"muerta_the_calling","actor":7,"at":1016200,"target":3,"point":[14318,20953],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(1016200);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14319,20953]}),assert.AssertionError);
   const views=[[1016199,0,0,0],[1016200,1,1,1],[1016559,1,1,1],[1016560,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166189874':[
  ['muerta_spectral_slug','badges',({at,statuses})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_muerta_spectral_slug_ethereal");
   const status=statuses[0].find(s=>s.skill==="muerta_spectral_slug" && s.kind==="modifier_muerta_spectral_slug_ethereal" && s.from===2065.167);
   assert.ok(status);
   const interval={"from":2065.167,"end":2067.433,"target":0,"expectedEnd":2067.417,"kind":"modifier_muerta_spectral_slug_ethereal","skill":"muerta_spectral_slug","mask":15,"flags":0,"removed":2067.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_muerta_spectral_slug_ethereal","skill":"muerta_spectral_slug","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(2065167);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   const views=[[2065166,0,0,0],[2065167,1,1,1],[2067432,1,1,1],[2067433,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['muerta_spectral_slug','flights',({at})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="muerta_spectral_slug" && r.cast===1609 && r.handle===1073756816);
   const expected={"key":"muerta_spectral_slug","actor":6,"target":1,"attack":false,"head":[11954.947368421053,14882.624060150376],"tail":[11668,14921],"cast":1609,"handle":1073756816,"from":2033567,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(2033683);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073756817}),assert.AssertionError);
   const views=[[2033566,0,0,0],[2033567,1,0,0],[2033683,1,0,0],[2033799,1,0,0],[2033800,0,0,0]];
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
