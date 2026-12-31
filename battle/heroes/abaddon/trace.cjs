// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166189909':[
  ['abaddon_death_coil','casts',{"at":826867,"views":[[826866,0,0,0],[826867,1,1,1],[827626,1,1,1],[827627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="abaddon_death_coil" && r.cast===804 && r.actor===7);
   const expected={"key":"abaddon_death_coil","item":false,"actor":7,"point":[11934,18611],"aim":[11958,18406],"origin":[11934,18611],"at":826867,"cast":804,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11935,18611]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abaddon_death_coil','hits',{"at":826867,"views":[[826866,0,0,0],[826867,1,1,1],[827226,1,1,1],[827227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="abaddon_death_coil" && r.at===826867 && r.actor===7 && r.target===7);
   const expected={"key":"abaddon_death_coil","actor":7,"at":826867,"target":7,"point":[11934,18611],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11935,18611]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169499873':[
  ['abaddon_aphotic_shield','badges',{"at":34300,"views":[[34299,0,0,0],[34300,1,1,1],[42832,1,1,1],[42833,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_abaddon_aphotic_shield");
   const status=statuses[0].find(s=>s.skill==="abaddon_aphotic_shield" && s.kind==="modifier_abaddon_aphotic_shield" && s.from===34.3);
   assert.ok(status);
   const interval={"from":34.3,"end":42.833,"target":0,"expectedEnd":46.3,"kind":"modifier_abaddon_aphotic_shield","skill":"abaddon_aphotic_shield","mask":15,"flags":0,"removed":42.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_abaddon_aphotic_shield","skill":"abaddon_aphotic_shield","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abaddon_borrowed_time','badges',{"at":492800,"views":[[492799,0,0,0],[492800,1,1,1],[496799,1,1,1],[496800,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_abaddon_borrowed_time");
   const status=statuses[0].find(s=>s.skill==="abaddon_borrowed_time" && s.kind==="modifier_abaddon_borrowed_time" && s.from===492.8);
   assert.ok(status);
   const interval={"from":492.8,"end":496.8,"target":0,"expectedEnd":496.8,"kind":"modifier_abaddon_borrowed_time","skill":"abaddon_borrowed_time","mask":15,"flags":0,"removed":496.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_abaddon_borrowed_time","skill":"abaddon_borrowed_time","rank":4,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abaddon_death_coil','badges',{"at":1193467,"views":[[1193466,0,0,0],[1193467,1,1,1],[1194399,1,1,1],[1194400,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_abaddon_mist_coil_effect");
   const status=statuses[1].find(s=>s.skill==="abaddon_death_coil" && s.kind==="modifier_abaddon_mist_coil_effect" && s.from===1193.467);
   assert.ok(status);
   const interval={"from":1193.467,"end":1194.4,"target":1,"expectedEnd":1194.3670000000002,"kind":"modifier_abaddon_mist_coil_effect","skill":"abaddon_death_coil","mask":15,"flags":0,"removed":1194.4};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_abaddon_mist_coil_effect","skill":"abaddon_death_coil","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abaddon_death_coil','flights',{"at":1024866,"views":[[1024732,0,0,0],[1024733,1,0,0],[1024866,1,0,0],[1024999,1,0,0],[1025000,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="abaddon_death_coil" && r.cast===2420 && r.handle===1073750086);
   const expected={"key":"abaddon_death_coil","actor":0,"target":-1,"attack":false,"head":[9806.470149253732,17781.79104477612],"tail":[9869,17621],"cast":2420,"handle":1073750086,"from":1024733,"targetHandle":7719480};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073750087}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abaddon_frostmourne','badges',{"at":91967,"views":[[91966,0,0,0],[91967,1,1,1],[94966,1,1,1],[94967,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_abaddon_frostmourne_buff");
   const status=statuses[0].find(s=>s.skill==="abaddon_frostmourne" && s.kind==="modifier_abaddon_frostmourne_buff" && s.from===91.967);
   assert.ok(status);
   const interval={"from":91.967,"end":94.967,"target":0,"expectedEnd":94.967,"kind":"modifier_abaddon_frostmourne_buff","skill":"abaddon_frostmourne","mask":15,"flags":0,"removed":94.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_abaddon_frostmourne_buff","skill":"abaddon_frostmourne","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abaddon_withering_mist','badges',{"at":487933,"views":[[487932,0,0,0],[487933,1,1,1],[487934,1,1,1],[492932,1,0,1],[492933,0,0,0],[492934,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_abaddon_withering_mist_debuff");
   // Same-tick refresh. Preserve the discarded row and verify the live one separately.
   const simultaneous = Array.from(statuses[5]).filter(s => s.skill === 'abaddon_withering_mist' &&
     s.kind === 'modifier_abaddon_withering_mist_debuff' && s.from === 487.933);
   const interval={"from":487.933,"end":487.933,"target":5,"expectedEnd":492.933,"kind":"modifier_abaddon_withering_mist_debuff","skill":"abaddon_withering_mist","mask":15,"flags":0};
   const active = {...interval, actor:'abaddon', end:492.933, removed:492.933};
   const verifyPair = rows => {
    assert.equal(rows.length, 2);
    assert.deepEqual(fields(rows[0], interval), interval);
    assert.equal(rows[0].actor, 'abaddon');
    assert(!Object.hasOwn(rows[0], 'removed'));
    assert.deepEqual(fields(rows[1], active), active);
   };
   verifyPair(simultaneous);
   const [discarded, refreshed] = simultaneous;
   assert.throws(() => verifyPair([refreshed]), assert.AssertionError);
   assert.throws(() => verifyPair([refreshed, discarded]), assert.AssertionError);
   assert.throws(() => verifyPair([discarded, {...refreshed, removed:492.932}]), assert.AssertionError);
   const expected={"key":"modifier_abaddon_withering_mist_debuff","skill":"abaddon_withering_mist","rank":5,"benefit":null};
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
